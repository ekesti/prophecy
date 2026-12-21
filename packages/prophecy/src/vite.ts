import { existsSync } from 'node:fs'
import { readFile } from 'node:fs/promises'
import type { IncomingMessage, ServerResponse } from 'node:http'
import { join, relative, resolve as resolve_path, sep } from 'node:path'

import { asset_mime_type } from '#src/content/assets'
import { check_data_refs, collect_site_data } from '#src/data/collect'
import { deep_merge } from '#src/data/resolve'
import { format_diagnostic, has_errors } from '#src/diagnostics'
import type { Diagnostic } from '#src/diagnostics'
import { is_docs_site } from '#src/docs/nav'
import { build_search_index } from '#src/docs/search'
import type { SearchIndex } from '#src/docs/search-client'
import { resolve_from_module_dir, resolve_plugin_meta } from '#src/plugin'
import type { ResolvedPluginMeta } from '#src/plugin'
import { load_site } from '#src/resolve'
import type { ResolveOptions, Site } from '#src/resolve'
import type { StringCatalog } from '#src/runtime'
import { build_markdown_pages } from '#src/seo-routes'
import {
  check_strings,
  collect_site_strings,
  extract_strings_from_source,
} from '#src/strings/collect'
import type { DeclaredString } from '#src/strings/collect'

export const VIRTUAL_RUNTIME_ID = 'virtual:prophecy/runtime'
export const VIRTUAL_SERVER_ID = 'virtual:prophecy/server'
export const VIRTUAL_STRINGS_ID = 'virtual:prophecy/strings'
export const VIRTUAL_SEARCH_ID = 'virtual:prophecy/search'
export const VIRTUAL_SEARCH_PREFIX = 'virtual:prophecy/search/'
export const VIRTUAL_COMPONENTS_ID = 'virtual:prophecy/components'
export const VIRTUAL_SLOTS_ID = 'virtual:prophecy/slots'
export const VIRTUAL_THEME_ID = 'virtual:prophecy/theme'
export const VIRTUAL_PLUGINS_CLIENT_ID = 'virtual:prophecy/plugins/client'
export const VIRTUAL_PLUGINS_SERVER_ID = 'virtual:prophecy/plugins/server'

const RESOLVED_RUNTIME_ID = `\0${VIRTUAL_RUNTIME_ID}`
const RESOLVED_SERVER_ID = `\0${VIRTUAL_SERVER_ID}`
const RESOLVED_STRINGS_ID = `\0${VIRTUAL_STRINGS_ID}`
const RESOLVED_SEARCH_ID = `\0${VIRTUAL_SEARCH_ID}`
const RESOLVED_SEARCH_PREFIX = `\0${VIRTUAL_SEARCH_PREFIX}`
const RESOLVED_COMPONENTS_ID = `\0${VIRTUAL_COMPONENTS_ID}`
const RESOLVED_SLOTS_ID = `\0${VIRTUAL_SLOTS_ID}`
const RESOLVED_THEME_ID = `\0${VIRTUAL_THEME_ID}`
const RESOLVED_PLUGINS_CLIENT_ID = `\0${VIRTUAL_PLUGINS_CLIENT_ID}`
const RESOLVED_PLUGINS_SERVER_ID = `\0${VIRTUAL_PLUGINS_SERVER_ID}`

const VIRTUAL_MAP: Readonly<Record<string, string>> = {
  [VIRTUAL_RUNTIME_ID]: RESOLVED_RUNTIME_ID,
  [VIRTUAL_SERVER_ID]: RESOLVED_SERVER_ID,
  [VIRTUAL_STRINGS_ID]: RESOLVED_STRINGS_ID,
  [VIRTUAL_SEARCH_ID]: RESOLVED_SEARCH_ID,
  [VIRTUAL_COMPONENTS_ID]: RESOLVED_COMPONENTS_ID,
  [VIRTUAL_SLOTS_ID]: RESOLVED_SLOTS_ID,
  [VIRTUAL_THEME_ID]: RESOLVED_THEME_ID,
  [VIRTUAL_PLUGINS_CLIENT_ID]: RESOLVED_PLUGINS_CLIENT_ID,
  [VIRTUAL_PLUGINS_SERVER_ID]: RESOLVED_PLUGINS_SERVER_ID,
}

const COMPONENT_CANDIDATES = [
  'components.ts',
  'components.mts',
  'components.js',
  'components.mjs',
]

const SLOT_CANDIDATES = ['slots.ts', 'slots.mts', 'slots.js', 'slots.mjs']

const CONFIG_CANDIDATES = [
  'prophecy.config.ts',
  'prophecy.config.mts',
  'prophecy.config.mjs',
  'prophecy.config.js',
]

const SOURCE_FILE = /\.(?:svelte|ts|mts|js|mjs)$/

export interface ProphecyViteOptions extends ResolveOptions {
  /**
   * Site root directory; defaults to `process.cwd()`.
   */
  readonly root?: string
  /**
   * Source folder scanned for co-located `strings(...)` calls; defaults to
   * `'src'`.
   */
  readonly src?: string
  /**
   * Extra plugin specifiers from `prophecy.config.*`.
   */
  readonly plugins?: readonly string[]
  /**
   * Browser-safe client entry specifiers extracted from inline plugins in
   * `prophecy.config.*`.
   */
  readonly clientPlugins?: readonly string[]
  /**
   * Server-only entry specifiers extracted from inline plugins in
   * `prophecy.config.*`.
   */
  readonly serverPlugins?: readonly string[]
  /**
   * Pre-resolved stylesheet specifiers extracted from inline plugins in
   * `prophecy.config.*`.
   */
  readonly pluginStyles?: readonly string[]
  /**
   * Absolute path to `prophecy.config.*`, when present.
   */
  readonly configFile?: string
  /**
   * True when `prophecy.config.*` exports inline `ProphecyPlugin` objects.
   */
  readonly hasInlinePlugins?: boolean
  /**
   * True when `prophecy.config.*` declares `markdown.comarkPlugins`.
   */
  readonly hasMarkdownComark?: boolean
}

export interface SerializeThemeOptions {
  /**
   * Resolved plugin stylesheet specifiers imported before brand and user
   * stylesheets (`@layer prophecy.plugins` before `@layer
   * prophecy.brand`).
   */
  readonly pluginStyles?: readonly string[]
}

export interface SerializePluginsClientOptions {
  /**
   * Resolved client-safe plugin entry specifiers (NEVER
   * `prophecy.config.*`).
   */
  readonly entries?: readonly string[]
}

export interface SerializePluginsServerOptions {
  /**
   * Resolved server-safe plugin entry specifiers.
   */
  readonly entries?: readonly string[]
  readonly configFile?: string
  readonly hasInlinePlugins?: boolean
  readonly hasMarkdownComark?: boolean
}

interface _ModuleNodeLike {
  readonly id?: string | null
}

type _Middleware = (
  req: IncomingMessage,
  res: ServerResponse,
  next: () => void,
) => void

interface _WatchServer {
  readonly watcher: {
    add(paths: string | readonly string[]): unknown
    unwatch?(paths: string | readonly string[]): unknown
    on(event: string, listener: (file: string) => void): unknown
  }
  readonly moduleGraph: {
    invalidateAll(): void
    getModuleById?(id: string): _ModuleNodeLike | undefined
    invalidateModule?(mod: _ModuleNodeLike): void
  }
  readonly ws: {
    send(payload: { type: 'full-reload' }): void
  }
  readonly middlewares?: {
    use(fn: _Middleware): unknown
  }
}

interface _BundleContext {
  readonly environment?: { readonly name?: string }
  emitFile(asset: {
    readonly type: 'asset'
    readonly fileName: string
    readonly source: Uint8Array
  }): string
}

export interface ProphecyVitePlugin {
  readonly name: string
  resolveId(id: string): string | undefined
  buildStart(): Promise<void>
  load(id: string): Promise<string | undefined>
  transform(code: string, id: string): null
  configureServer(server: _WatchServer): void
  generateBundle(
    this: _BundleContext,
    options: unknown,
    bundle: Readonly<Record<string, unknown>>,
  ): Promise<void>
}

function serialize_entries(entries: readonly [unknown, unknown][]): string {
  return entries
    .map(([key, value]) => `[${to_js(key)},${to_js(value)}]`)
    .join(',')
}

function serialize_object(record: Record<string, unknown>): string {
  return Object.entries(record)
    .filter(([, value]) => value !== undefined)
    .map(([key, value]) => `${JSON.stringify(key)}:${to_js(value)}`)
    .join(',')
}

function serialize_object_value(value: object): string {
  if (value instanceof Map) {
    return `new Map([${serialize_entries([...value.entries()])}])`
  }
  if (value instanceof Date) return `new Date(${value.getTime()})`
  if (Array.isArray(value)) return `[${value.map(to_js).join(',')}]`
  return `{${serialize_object(value as Record<string, unknown>)}}`
}

function to_js(value: unknown): string {
  if (value !== null && typeof value === 'object') {
    return serialize_object_value(value)
  }
  return JSON.stringify(value)
}

function merge_string_layer(
  base: Readonly<Record<string, unknown>> | undefined,
  overlay: Readonly<Record<string, unknown>> | undefined,
): Readonly<Record<string, unknown>> | undefined {
  if (base && overlay) return deep_merge(base, overlay)
  return overlay ?? base
}

function locale_strings(
  site: Site,
  locale: string,
): Readonly<Record<string, unknown>> | undefined {
  return site.data.strings.get(locale)?.value
}

/**
 * Collects per-locale `_strings.toml` tables from `site.data`, merging any
 * `content/_strings.toml` underneath each locale.
 */
export function extractStrings(site: Site): StringCatalog {
  const base = site.data.base_strings?.value
  const out: Record<string, Readonly<Record<string, unknown>>> = {}

  for (const locale of site.spec.i18n.locales) {
    const merged = merge_string_layer(base, locale_strings(site, locale))

    if (merged) out[locale] = merged
  }

  return out
}

/**
 * Serializes a resolved `Site` into an ESM snippet exporting `site`,
 * preserving `Map` and `Date` values with zero runtime filesystem reads.
 */
export function serializeSite(site: Site): string {
  return `export const site = ${to_js(site)};\n`
}

/**
 * Serializes the isomorphic `virtual:prophecy/runtime` module (safe for
 * both client and server bundles).
 */
export function serializeRuntime(site: Site): string {
  const i18n = to_js(site.spec.i18n)
  const strings = to_js(extractStrings(site))

  return `import {
  delocalizePath,
  localeOf as detectLocale,
  lookupString,
  pathOf as buildPath,
  registerRuntime,
} from '@ekesti/prophecy/internal/runtime'

export const i18n = ${i18n}
export const catalog = ${strings}

function browserLocale() {
  if (typeof window !== 'undefined') {
    return detectLocale(i18n, window.location.pathname)
  }
  return i18n.default
}

registerRuntime(
  {
    i18n,
    get_locale: browserLocale,
    resolve_string: (path, locale) => lookupString(i18n, catalog, path, locale),
  },
  'client',
)

export const reroute = ({ url }) => delocalizePath(i18n, url.pathname)
export const localeOf = (input) => detectLocale(i18n, input)
export const delocalize = (input) => delocalizePath(i18n, input)
export const pathOf = (slug, locale = browserLocale()) =>
  buildPath(i18n, locale, slug)
`
}

/**
 * Serializes the server-only `virtual:prophecy/server` module with
 * `AsyncLocalStorage`-isolated per-request locale handling, in-memory
 * preprocessed Markdown documents (zero runtime disk reads), and `Vary:
 * Accept` content negotiation.
 */
export function serializeServer(
  site: Site,
  markdown_pages: ReadonlyMap<string, string> = new Map(),
): string {
  const strings = to_js(extractStrings(site))
  const serialized_markdown = to_js(markdown_pages)

  return `import { AsyncLocalStorage } from 'node:async_hooks'
import {
  appendVaryAccept,
  isNegotiableMarkdownPath,
  localeOf as detectLocale,
  lookupString,
  negotiateMarkdownResponse,
  registerRuntime,
} from '@ekesti/prophecy/internal'

${serializeSite(site)}
export const markdownPages = ${serialized_markdown}
const catalog = ${strings}
const storage = new AsyncLocalStorage()

registerRuntime(
  {
    i18n: site.spec.i18n,
    get_locale: () => storage.getStore() ?? site.spec.i18n.default,
    resolve_string: (path, locale) =>
      lookupString(site.spec.i18n, catalog, path, locale),
    get_site: () => site,
  },
  'server',
)

export const handle = async ({ event, resolve }) => {
  const markdown = await negotiateMarkdownResponse(site, event.request, {
    markdownPages,
  })

  if (markdown) return markdown
  const { pathname } = new URL(event.request.url)
  const locale = detectLocale(site.spec.i18n, pathname)
  const response = await storage.run(locale, () =>
    resolve(event, {
      transformPageChunk: ({ html }) =>
        html.replace('%prophecy.lang%', locale),
    }),
  )

  if (
    response instanceof Response &&
    isNegotiableMarkdownPath(site, pathname)
  ) {
    return appendVaryAccept(response)
  }
  return response
}
`
}

/**
 * Serializes the live collected string manifest
 * (`virtual:prophecy/strings`).
 */
export function serializeStringsManifest(
  declared: readonly DeclaredString[],
): string {
  return `export const declared = ${to_js(declared)};\n`
}

/**
 * Serializes the lazy per-locale search loader (`virtual:prophecy/search`),
 * returning v2 `SearchIndex` bundles directly.
 */
export function serializeSearchLoader(site: Site): string {
  if (!is_docs_site(site)) {
    return [
      'export async function loadSearchIndex() { return { version: 2, records: [], postings: {} }; }',
      '',
    ].join('\n')
  }
  const entries = site.spec.i18n.locales
    .map(
      (locale) =>
        `  ${JSON.stringify(locale)}: () => import(${JSON.stringify(`${VIRTUAL_SEARCH_PREFIX}${locale}`)}),`,
    )
    .join('\n')
  const fallback = JSON.stringify(site.spec.i18n.default)

  return `const loaders = {\n${entries}\n}\n\nexport async function loadSearchIndex(locale) {\n  const load = loaders[locale] ?? loaders[${fallback}]\n  if (!load) return { version: 2, records: [], postings: {} }\n  const mod = await load()\n  return mod.index\n}\n`
}

/**
 * Serializes a single locale's v2 `SearchIndex` chunk
 * (`virtual:prophecy/search/<locale>`).
 */
export function serializeSearchLocale(index: SearchIndex): string {
  return [
    `export const index = ${to_js(index)};`,
    'export default index;',
    '',
  ].join('\n')
}

/**
 * Serializes the optional site component registry
 * (`virtual:prophecy/components`).
 */
export function serializeComponents(file: string | undefined): string {
  if (!file) {
    return 'export const components = {};\nexport default components;\n'
  }
  return [
    `import * as userComponents from ${JSON.stringify(file)};`,
    "export const components = Reflect.get(userComponents, 'components') ?? Reflect.get(userComponents, 'default') ?? {};",
    'export default components;',
    '',
  ].join('\n')
}

/**
 * Serializes `virtual:prophecy/slots`: merges client plugin `slots` with
 * auto-discovered `src/slots.{ts,mts,js,mjs}` (site slots win over plugin
 * slots).
 */
export function serializeSlots(file: string | undefined): string {
  if (!file) {
    return [
      `import { slots as pluginSlots } from ${JSON.stringify(VIRTUAL_PLUGINS_CLIENT_ID)};`,
      'export const slots = { ...pluginSlots };',
      'export default slots;',
      '',
    ].join('\n')
  }
  return [
    `import { slots as pluginSlots } from ${JSON.stringify(VIRTUAL_PLUGINS_CLIENT_ID)};`,
    `import * as userSlotsMod from ${JSON.stringify(file)};`,
    'const userSlots = userSlotsMod.slots ?? userSlotsMod.default ?? {};',
    'export const slots = { ...pluginSlots, ...userSlots };',
    'export default slots;',
    '',
  ].join('\n')
}

function detect_user_theme_css(site: Site): string[] {
  const candidates = [
    join(site.root, 'content', '_theme.css'),
    join(site.root, 'src', 'theme.css'),
    ...(site.spec.theme.css
      ? [resolve_path(site.root, site.spec.theme.css)]
      : []),
  ]

  return [...new Set(candidates.filter((file) => existsSync(file)))]
}

function brand_style_specifiers(site: Site): readonly string[] {
  const styles = site.brand?.styles ?? []

  return styles.map((style) =>
    resolve_from_module_dir(site.brandDir, site.root, style),
  )
}

function dedupe_imports(specifiers: readonly string[]): string[] {
  return [...new Set(specifiers)].map(
    (specifier) => `import ${JSON.stringify(specifier)}`,
  )
}

/**
 * Serializes `virtual:prophecy/theme`: imports Prophecy core stylesheets,
 * plugin styles (`@layer prophecy.plugins`), brand layer styles (`@layer
 * prophecy.brand`, resolved relative to the brand module directory), and
 * user CSS overrides (`content/_theme.css`, `src/theme.css`,
 * `[theme].css`). Never eagerly imports brand JS into client bundles.
 */
export function serializeTheme(
  site: Site,
  options: SerializeThemeOptions = {},
): string {
  const stylesheets = [
    '@ekesti/prophecy/ui/chrome.css',
    '@ekesti/prophecy/docs/styles/tokens.css',
    '@ekesti/prophecy/docs/styles/prose.css',
    ...(options.pluginStyles ?? []),
    ...brand_style_specifiers(site),
    ...detect_user_theme_css(site),
  ]

  return [
    ...dedupe_imports(stylesheets),
    '',
    `export const theme = ${to_js(site.spec.theme)}`,
    `export const grain = ${to_js(site.spec.theme.grain)}`,
    '',
  ].join('\n')
}

function unique_plugin_specifiers(
  site: Site,
  extra: readonly string[] | undefined,
): string[] {
  return [...new Set([...site.spec.plugins, ...(extra ?? [])])]
}

function brand_client_entry(site: Site): string | undefined {
  const client = site.brand?.client

  return client
    ? resolve_from_module_dir(site.brandDir, site.root, client)
    : undefined
}

/**
 * Serializes browser-safe `virtual:prophecy/plugins/client`: imports ONLY
 * client plugin entrypoints (plus optional `brand.client`) and NEVER
 * imports `prophecy.config.*` or server-only `loadPageData`/`node:*` code.
 */
export function serializePluginsClient(
  site: Site,
  options: SerializePluginsClientOptions = {},
): string {
  const brand_client = brand_client_entry(site)
  const entries = [
    ...new Set([
      ...(options.entries ?? []),
      ...(brand_client ? [brand_client] : []),
    ]),
  ]
  const imports = entries.map(
    (entry, i) => `import * as _p${i} from ${JSON.stringify(entry)}`,
  )
  const items = entries.map(
    (_, i) => `_p${i}.default ?? _p${i}.plugin ?? _p${i}`,
  )

  return [
    ...imports,
    '',
    `export const plugins = [${items.join(', ')}].filter(Boolean)`,
    'export const components = Object.assign({}, ...plugins.map((p) => p.components ?? {}))',
    'export const slots = Object.assign({}, ...plugins.map((p) => p.slots ?? {}))',
    'export default plugins',
    '',
  ].join('\n')
}

function needs_server_config_import(
  options: SerializePluginsServerOptions,
): boolean {
  const has_hooks =
    (options.hasInlinePlugins ?? false) ||
    (options.hasMarkdownComark ?? false)

  return Boolean(options.configFile && has_hooks)
}

function format_server_comark_line(include_markdown: boolean): string {
  return include_markdown
    ? 'export const comarkPlugins = [...plugins.flatMap((p) => p.comarkPlugins ?? []), ...(_userConfig?.markdown?.comarkPlugins ?? [])]'
    : 'export const comarkPlugins = plugins.flatMap((p) => p.comarkPlugins ?? [])'
}

function server_config_imports(
  options: SerializePluginsServerOptions,
  import_config: boolean,
): string[] {
  return import_config && options.configFile
    ? [`import _userConfig from ${JSON.stringify(options.configFile)}`]
    : []
}

function server_inline_items(
  options: SerializePluginsServerOptions,
  import_config: boolean,
): string[] {
  return import_config && options.hasInlinePlugins
    ? [
        "...((_userConfig?.plugins ?? []).filter((p) => p && typeof p === 'object'))",
      ]
    : []
}

/**
 * Serializes server-only `virtual:prophecy/plugins/server`: imports server
 * plugin entrypoints and `prophecy.config.*`, exporting `plugins`,
 * `comarkPlugins` (including `config.markdown.comarkPlugins`), and
 * `loadPluginPageData`.
 */
export function serializePluginsServer(
  options: SerializePluginsServerOptions = {},
): string {
  const entries = [...new Set(options.entries ?? [])]
  const import_config = needs_server_config_import(options)
  const imports = [
    ...entries.map(
      (entry, i) => `import * as _p${i} from ${JSON.stringify(entry)}`,
    ),
    ...server_config_imports(options, import_config),
  ]
  const items = [
    ...entries.map((_, i) => `_p${i}.default ?? _p${i}.plugin ?? _p${i}`),
    ...server_inline_items(options, import_config),
  ]
  const comark_line = format_server_comark_line(
    Boolean(import_config && options.hasMarkdownComark),
  )

  return [
    ...imports,
    '',
    `export const plugins = [${items.join(', ')}].filter(Boolean)`,
    comark_line,
    'export async function loadPluginPageData(ctx) {',
    '  const out = {}',
    '  for (const plugin of plugins) {',
    '    if (!plugin.loadPageData || !plugin.dataKey) continue',
    '    out[plugin.dataKey] = await plugin.loadPageData(ctx)',
    '  }',
    '  return out',
    '}',
    'export default plugins',
    '',
  ].join('\n')
}

function find_first_candidate(
  dir: string,
  candidates: readonly string[],
): string | undefined {
  for (const name of candidates) {
    const file = join(dir, name)

    if (existsSync(file)) return file
  }
  return undefined
}

function resolve_virtual_id(id: string): string | undefined {
  if (Object.hasOwn(VIRTUAL_MAP, id)) return VIRTUAL_MAP[id]
  if (id.startsWith(VIRTUAL_SEARCH_PREFIX)) return `\0${id}`
  return undefined
}

function mounted_source_dirs(root: string, site: Site): string[] {
  return Object.values(site.spec.collections)
    .map((collection) => collection.source)
    .filter((source): source is string => typeof source === 'string')
    .map((source) => resolve_path(root, source))
}

function is_watched(file: string, targets: readonly string[]): boolean {
  const normalized = resolve_path(file)

  return targets.some(
    (target) =>
      normalized === target || normalized.startsWith(`${target}${sep}`),
  )
}

function strip_query(id: string): string {
  const q = id.indexOf('?')

  return q === -1 ? id : id.slice(0, q)
}

function group_by_file(
  declared: readonly DeclaredString[],
): Map<string, DeclaredString[]> {
  const grouped = new Map<string, DeclaredString[]>()

  for (const item of declared) {
    const list = grouped.get(item.file) ?? []

    list.push(item)
    grouped.set(item.file, list)
  }

  return grouped
}

function flatten_manifest(
  by_file: ReadonlyMap<string, readonly DeclaredString[]>,
): DeclaredString[] {
  return [...by_file.values()]
    .flat()
    .toSorted((a, b) => a.key.localeCompare(b.key))
}

function same_entries(
  a: readonly DeclaredString[] | undefined,
  b: readonly DeclaredString[],
): boolean {
  if (!a || a.length !== b.length) return false
  return a.every(
    (item, i) =>
      item.key === b[i]?.key && item.defaultValue === b[i]?.defaultValue,
  )
}

function emit_diagnostics(
  diagnostics: readonly Diagnostic[],
  strict: boolean,
  message: string,
): void {
  for (const diagnostic of diagnostics) {
    console.warn(format_diagnostic(diagnostic))
  }
  if (strict && has_errors(diagnostics)) {
    throw new Error(message)
  }
}

function report_string_diagnostics(
  site: Site,
  declared: readonly DeclaredString[],
  strict: boolean,
): void {
  emit_diagnostics(
    check_strings(site, declared),
    strict,
    'String declarations or translations have errors',
  )
}

function invalidate_virtual_ids(
  server: _WatchServer,
  ids: readonly string[],
): boolean {
  const graph = server.moduleGraph

  if (!graph.getModuleById || !graph.invalidateModule) return false
  for (const id of ids) {
    const mod = graph.getModuleById(id)

    if (mod) graph.invalidateModule(mod)
  }
  return true
}

function request_pathname(req: IncomingMessage): string | undefined {
  if (req.method !== 'GET' && req.method !== 'HEAD') return undefined
  const raw = strip_query(req.url ?? '')

  try {
    return decodeURIComponent(raw)
  } catch {
    return raw
  }
}

async function serve_asset_request(
  root: string,
  ensure_site: () => Promise<Site>,
  req: IncomingMessage,
  res: ServerResponse,
): Promise<boolean> {
  const pathname = request_pathname(req)

  if (!pathname) return false
  const site = await ensure_site()
  const absolute = site.assets.get(pathname)

  if (!absolute) return false
  if (existsSync(join(root, 'static', pathname.replace(/^\/+/, '')))) {
    return false
  }
  const bytes = await readFile(absolute)

  res.statusCode = 200
  res.setHeader('Content-Type', asset_mime_type(absolute))
  res.end(req.method === 'HEAD' ? undefined : bytes)
  return true
}

async function dispatch_asset_middleware(
  root: string,
  ensure_site: () => Promise<Site>,
  req: IncomingMessage,
  res: ServerResponse,
  next: () => void,
): Promise<void> {
  try {
    const handled = await serve_asset_request(root, ensure_site, req, res)

    if (!handled) next()
  } catch {
    next()
  }
}

function create_asset_middleware(
  root: string,
  ensure_site: () => Promise<Site>,
): _Middleware {
  return (req, res, next) => {
    void dispatch_asset_middleware(root, ensure_site, req, res, next)
  }
}

function is_client_bundle(ctx: _BundleContext, options: unknown): boolean {
  if (ctx.environment?.name) return ctx.environment.name === 'client'
  const opts = options as { readonly ssr?: boolean } | undefined

  return opts?.ssr !== true
}

function collect_plugin_styles(
  metas: readonly ResolvedPluginMeta[],
  extra: readonly string[] | undefined,
): string[] {
  return [
    ...new Set([...metas.flatMap((meta) => meta.styles), ...(extra ?? [])]),
  ]
}

function collect_client_entries(
  metas: readonly ResolvedPluginMeta[],
  extra: readonly string[] | undefined,
): string[] {
  return [
    ...new Set([
      ...metas.flatMap((meta) =>
        meta.clientEntry ? [meta.clientEntry] : [],
      ),
      ...(extra ?? []),
    ]),
  ]
}

function collect_server_entries(
  metas: readonly ResolvedPluginMeta[],
  extra: readonly string[] | undefined,
): string[] {
  return [
    ...new Set([
      ...metas.flatMap((meta) =>
        meta.serverEntry ? [meta.serverEntry] : [],
      ),
      ...(extra ?? []),
    ]),
  ]
}

/**
 * Vite plugin exposing Prophecy's virtual modules (`runtime`, `server`,
 * `strings`, `search`, `components`, `slots`, `theme`, `plugins/client`,
 * `plugins/server`), dev asset serving, granular HMR, and build-time
 * content asset emission.
 */
export function prophecy(
  options: ProphecyViteOptions = {},
): ProphecyVitePlugin {
  const root = resolve_path(options.root ?? '.')
  const config = options.config ?? 'prophecy.toml'
  const src_name = options.src ?? 'src'
  const src_dir = join(root, src_name)
  const app_dir = join(root, '.prophecy', 'app')
  const base_targets = [
    join(root, config),
    join(root, 'content'),
    ...CONFIG_CANDIDATES.map((name) => join(root, name)),
  ]
  const theme_targets = [
    join(root, 'content', '_theme.css'),
    join(src_dir, 'theme.css'),
  ]
  const component_targets = COMPONENT_CANDIDATES.map((name) =>
    join(src_dir, name),
  )
  const slot_targets = SLOT_CANDIDATES.map((name) => join(src_dir, name))

  let cached_site: Site | undefined
  let cached_plugins: readonly ResolvedPluginMeta[] | undefined
  let search_cache = new Map<string, string>()
  let by_file = new Map<string, DeclaredString[]>()
  let dev_server: _WatchServer | undefined
  const watched_sources = new Set<string>()
  const watched_theme_css = new Set<string>()

  function all_content_targets(): string[] {
    return [
      ...base_targets,
      ...watched_sources,
      ...component_targets,
      ...slot_targets,
    ]
  }

  function all_theme_targets(): string[] {
    return [...theme_targets, ...watched_theme_css]
  }

  function remove_stale_watches(
    server: _WatchServer,
    current: Set<string>,
    next_set: ReadonlySet<string>,
  ): void {
    for (const old_path of current) {
      if (next_set.has(old_path)) continue
      current.delete(old_path)
      server.watcher.unwatch?.(old_path)
    }
  }

  function add_new_watches(
    server: _WatchServer,
    current: Set<string>,
    next_set: ReadonlySet<string>,
  ): void {
    for (const path of next_set) {
      if (current.has(path)) continue
      current.add(path)
      server.watcher.add(path)
    }
  }

  function sync_watched_set(
    current: Set<string>,
    next: readonly string[],
  ): void {
    if (!dev_server) return
    const next_set = new Set(next)

    remove_stale_watches(dev_server, current, next_set)
    add_new_watches(dev_server, current, next_set)
  }

  function sync_dynamic_watchers(site: Site): void {
    sync_watched_set(watched_sources, mounted_source_dirs(root, site))
    sync_watched_set(
      watched_theme_css,
      site.spec.theme.css ? [resolve_path(root, site.spec.theme.css)] : [],
    )
  }

  async function ensure_site(): Promise<Site> {
    if (!cached_site) {
      cached_site = await load_site(root, {
        config: options.config,
        drafts: options.drafts,
        brand: options.brand,
        brandDir: options.brandDir,
      })
      sync_dynamic_watchers(cached_site)
    }
    return cached_site
  }

  async function ensure_plugin_metas(
    site: Site,
  ): Promise<readonly ResolvedPluginMeta[]> {
    if (!cached_plugins) {
      const specifiers = unique_plugin_specifiers(site, options.plugins)

      cached_plugins = await Promise.all(
        specifiers.map((spec) => resolve_plugin_meta(site.root, spec)),
      )
    }
    return cached_plugins
  }

  async function refresh_manifest(
    strict: boolean,
  ): Promise<DeclaredString[]> {
    const site = await ensure_site()
    const [declared, data_refs] = await Promise.all([
      collect_site_strings(root, src_name, {
        include_docs: is_docs_site(site),
      }),
      collect_site_data(root, src_name),
    ])

    by_file = group_by_file(declared)
    report_string_diagnostics(site, declared, strict)
    emit_diagnostics(
      check_data_refs(site, data_refs),
      strict,
      'Declared data references have missing files',
    )
    return declared
  }

  async function load_search_locale(locale: string): Promise<string> {
    const cached = search_cache.get(locale)

    if (cached !== undefined) return cached
    const site = await ensure_site()
    const code = serializeSearchLocale(
      await build_search_index(site, locale),
    )

    search_cache.set(locale, code)
    return code
  }

  async function load_server_module(site: Site): Promise<string> {
    const markdown_pages = await build_markdown_pages(site)

    return serializeServer(site, markdown_pages)
  }

  async function load_theme_module(site: Site): Promise<string> {
    const metas = await ensure_plugin_metas(site)

    return serializeTheme(site, {
      pluginStyles: collect_plugin_styles(metas, options.pluginStyles),
    })
  }

  async function load_plugins_client_module(site: Site): Promise<string> {
    const metas = await ensure_plugin_metas(site)

    return serializePluginsClient(site, {
      entries: collect_client_entries(metas, options.clientPlugins),
    })
  }

  async function load_plugins_server_module(site: Site): Promise<string> {
    const metas = await ensure_plugin_metas(site)

    return serializePluginsServer({
      entries: collect_server_entries(metas, options.serverPlugins),
      configFile: options.configFile,
      hasInlinePlugins: options.hasInlinePlugins,
      hasMarkdownComark: options.hasMarkdownComark,
    })
  }

  const async_loaders: Readonly<
    Record<string, (site: Site) => Promise<string> | string>
  > = {
    [RESOLVED_RUNTIME_ID]: serializeRuntime,
    [RESOLVED_SERVER_ID]: load_server_module,
    [RESOLVED_SEARCH_ID]: serializeSearchLoader,
    [RESOLVED_THEME_ID]: load_theme_module,
    [RESOLVED_PLUGINS_CLIENT_ID]: load_plugins_client_module,
    [RESOLVED_PLUGINS_SERVER_ID]: load_plugins_server_module,
  }

  const static_loaders: Readonly<Record<string, () => string>> = {
    [RESOLVED_STRINGS_ID]: () =>
      serializeStringsManifest(flatten_manifest(by_file)),
    [RESOLVED_COMPONENTS_ID]: () =>
      serializeComponents(
        find_first_candidate(src_dir, COMPONENT_CANDIDATES),
      ),
    [RESOLVED_SLOTS_ID]: () =>
      serializeSlots(find_first_candidate(src_dir, SLOT_CANDIDATES)),
  }

  async function load_virtual_module(
    id: string,
  ): Promise<string | undefined> {
    const sync_load = static_loaders[id]

    if (sync_load) return sync_load()
    if (id.startsWith(RESOLVED_SEARCH_PREFIX)) {
      return load_search_locale(id.slice(RESOLVED_SEARCH_PREFIX.length))
    }
    const loader = async_loaders[id]

    return loader ? loader(await ensure_site()) : undefined
  }

  function source_label(file: string): string | undefined {
    if (is_watched(file, [src_dir])) {
      return relative(root, file)
    }
    if (is_watched(file, [app_dir])) {
      const rel = relative(app_dir, file)

      return existsSync(join(src_dir, rel))
        ? join(src_name, rel)
        : `@ekesti/prophecy/app/${rel}`
    }
    return undefined
  }

  function update_source_file(rel: string, code: string): void {
    const next = extract_strings_from_source(code, rel)

    if (same_entries(by_file.get(rel), next)) return
    if (next.length > 0) by_file.set(rel, next)
    else by_file.delete(rel)
    if (cached_site) {
      report_string_diagnostics(
        cached_site,
        flatten_manifest(by_file),
        false,
      )
    }
  }

  function markdown_invalidation_ids(): string[] {
    const locales = cached_site?.spec.i18n.locales ?? []

    return [
      RESOLVED_SERVER_ID,
      RESOLVED_SEARCH_ID,
      ...locales.map((locale) => `${RESOLVED_SEARCH_PREFIX}${locale}`),
    ]
  }

  function invalidate_content_change(
    server: _WatchServer,
    md_only: boolean,
  ): void {
    const ids = markdown_invalidation_ids()

    cached_site = undefined
    cached_plugins = undefined
    search_cache = new Map()
    if (!md_only || !invalidate_virtual_ids(server, ids)) {
      server.moduleGraph.invalidateAll()
    }
    server.ws.send({ type: 'full-reload' })
  }

  function handle_file_event(
    server: _WatchServer,
    event: 'add' | 'change' | 'unlink',
    file: string,
  ): void {
    if (is_watched(file, all_theme_targets())) {
      if (event !== 'change') {
        invalidate_virtual_ids(server, [RESOLVED_THEME_ID])
        server.ws.send({ type: 'full-reload' })
      }
      return
    }
    if (!is_watched(file, all_content_targets())) return
    invalidate_content_change(
      server,
      event === 'change' && file.endsWith('.md'),
    )
  }

  return {
    name: 'prophecy-site',
    resolveId: resolve_virtual_id,
    async buildStart() {
      cached_site = undefined
      cached_plugins = undefined
      search_cache = new Map()
      await refresh_manifest(dev_server === undefined)
    },
    load: load_virtual_module,
    transform(code, id) {
      const file = strip_query(id)
      const label = SOURCE_FILE.test(file) ? source_label(file) : undefined

      if (label) {
        update_source_file(label, code)
      }
      return null
    },
    configureServer(server) {
      dev_server = server
      server.watcher.add([
        ...base_targets,
        ...theme_targets,
        ...component_targets,
        ...slot_targets,
      ])
      server.middlewares?.use(create_asset_middleware(root, ensure_site))

      server.watcher.on('add', (file) => {
        handle_file_event(server, 'add', file)
      })
      server.watcher.on('change', (file) => {
        handle_file_event(server, 'change', file)
      })
      server.watcher.on('unlink', (file) => {
        handle_file_event(server, 'unlink', file)
        if (is_watched(file, [src_dir])) {
          by_file.delete(relative(root, file))
        }
      })
    },
    async generateBundle(bundle_options, bundle) {
      if (!is_client_bundle(this, bundle_options)) return
      const site = await ensure_site()

      if (site.assets.size === 0) return
      await Promise.all(
        [...site.assets.entries()].map(async ([url, absolute]) => {
          const file_name = url.replace(/^\/+/, '')

          if (Object.hasOwn(bundle, file_name)) return
          if (existsSync(join(root, 'static', file_name))) return
          this.emitFile({
            type: 'asset',
            fileName: file_name,
            source: await readFile(absolute),
          })
        }),
      )
    },
  }
}

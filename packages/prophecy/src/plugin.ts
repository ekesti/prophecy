import { readFile } from 'node:fs/promises'
import { createRequire } from 'node:module'
import { dirname, join, resolve as resolve_path } from 'node:path'
import { fileURLToPath, pathToFileURL } from 'node:url'

import type { ComarkPlugin, MarkdownDocument } from 'comark'

import { error } from '#src/diagnostics'
import type { Diagnostic } from '#src/diagnostics'
import type { Entry, Site } from '#src/resolve'
import { PROPHECY_PAGE_DATA_KEY } from '#src/runtime'
import type {
  BrandConfig,
  HeadTag,
  Icon,
  Localized,
  SiteLogo,
  Spec,
  ThemeBrand,
} from '#src/spec/schema'

export { PROPHECY_PAGE_DATA_KEY }

/**
 * Named layout slots supported across Prophecy's built-in docs shell and
 * `virtual:prophecy/slots`.
 */
export const PROPHECY_SLOT_NAMES = [
  'navStart',
  'navEnd',
  'banner',
  'sidebarTop',
  'sidebarBottom',
  'docBefore',
  'docAfter',
  'asideTop',
  'asideBottom',
  'footerBefore',
  'footerAfter',
] as const

export type ProphecySlotName = (typeof PROPHECY_SLOT_NAMES)[number]

export type ProphecySlots = Partial<Record<ProphecySlotName, unknown>>

/**
 * Context passed to a plugin's server-side `loadPageData` hook.
 */
export interface ProphecyPageDataContext {
  readonly root: string
  readonly document: MarkdownDocument
  readonly entry?: Entry
  readonly site?: Site
  readonly locale?: string
}

export interface ProphecyBrandFonts {
  readonly display?: string
  readonly sans?: string
  readonly mono?: string
}

export interface ProphecyBrandDefaults {
  readonly site?: {
    readonly icon?: Icon
    readonly logo?: SiteLogo
  }
  readonly theme?: {
    readonly accent?: string
    readonly accentDark?: string
    readonly fonts?: ProphecyBrandFonts
  }
  readonly footer?: {
    readonly note?: Localized
  }
}

/**
 * Prophecy 0.2 plugin contract: bundles optional split `client` / `server`
 * entrypoints, MDC components, named layout slots, stylesheets, `<head>`
 * tags, default brand metadata, server-side page data loaders, and Comark
 * plugins.
 */
export interface ProphecyPlugin {
  readonly name: string
  /**
   * Optional browser-safe client module specifier (e.g.
   * `'@ekesti/prophecy-benchmark/client'`). When set,
   * `virtual:prophecy/plugins/client` imports ONLY this entrypoint.
   */
  readonly client?: string
  /**
   * Optional server-only module specifier (e.g.
   * `'@ekesti/prophecy-benchmark/server'`). When set,
   * `virtual:prophecy/plugins/server` imports ONLY this entrypoint.
   */
  readonly server?: string
  readonly components?: Readonly<Record<string, unknown>>
  readonly slots?: ProphecySlots
  readonly styles?: readonly string[]
  readonly head?: readonly HeadTag[]
  readonly defaults?: ProphecyBrandDefaults
  readonly dataKey?: string
  readonly loadPageData?: (context: ProphecyPageDataContext) => unknown
  readonly comarkPlugins?: readonly ComarkPlugin[]
}

/**
 * Prophecy 0.2 brand layer contract: clean specialization of
 * `ProphecyPlugin` carrying stylesheet specifiers (`@layer
 * prophecy.brand`), optional `<head>` tags / MDC components / layout slots,
 * and default site/theme/footer metadata that user sites can inherit and
 * override.
 */
export type ProphecyBrandLayer = Pick<
  ProphecyPlugin,
  | 'name'
  | 'client'
  | 'components'
  | 'slots'
  | 'styles'
  | 'head'
  | 'defaults'
>

/**
 * Type helper for authoring a Prophecy 0.2 plugin.
 */
export function definePlugin(plugin: ProphecyPlugin): ProphecyPlugin {
  return plugin
}

/**
 * Type helper for authoring a Prophecy 0.2 brand layer.
 */
export function defineBrand(brand: ProphecyBrandLayer): ProphecyBrandLayer {
  return brand
}

/**
 * Extracts the module specifier string from a `[theme].brand` spec value
 * (either a string or `{ from, ...options }`).
 */
export function brand_specifier(
  brand: ThemeBrand | undefined,
): string | undefined {
  if (!brand) return undefined
  return typeof brand === 'string' ? brand : brand.from
}

interface _BunResolver {
  readonly resolveSync?: (specifier: string, from: string) => string
}

function is_relative_specifier(specifier: string): boolean {
  return (
    specifier.startsWith('./') ||
    specifier.startsWith('../') ||
    specifier.startsWith('/')
  )
}

function resolve_bare_file(
  root: string,
  specifier: string,
): string | undefined {
  const bun = (globalThis as { Bun?: _BunResolver }).Bun

  if (typeof bun?.resolveSync === 'function') {
    try {
      return bun.resolveSync(specifier, root)
    } catch {
      return undefined
    }
  }
  try {
    const require = createRequire(join(root, 'package.json'))

    return require.resolve(specifier)
  } catch {
    return undefined
  }
}

/**
 * Resolves a package or relative module specifier from `root` to a local
 * filesystem path, or `undefined` if it cannot be resolved locally.
 */
export function resolve_module_file(
  root: string,
  specifier: string,
): string | undefined {
  if (is_relative_specifier(specifier)) {
    return resolve_path(root, specifier)
  }
  return resolve_bare_file(root, specifier)
}

/**
 * Resolves a package or relative module specifier from `root` to an import
 * URL suitable for dynamic ESM `import()`.
 */
export function resolve_module_specifier(
  root: string,
  specifier: string,
): string {
  const file = resolve_module_file(root, specifier)

  return file ? pathToFileURL(file).href : specifier
}

/**
 * Resolves a relative stylesheet or entrypoint specifier against a plugin
 * or brand module's directory (`base_dir`), falling back to `root`. Bare
 * package specifiers are returned untouched.
 */
export function resolve_from_module_dir(
  base_dir: string | undefined,
  root: string,
  specifier: string,
): string {
  if (specifier.startsWith('./') || specifier.startsWith('../')) {
    return resolve_path(base_dir ?? root, specifier)
  }
  return specifier
}

function as_record(value: unknown): Record<string, unknown> | undefined {
  return value !== null && typeof value === 'object'
    ? (value as Record<string, unknown>)
    : undefined
}

function pick_brand_export(
  record: Record<string, unknown>,
): Record<string, unknown> | undefined {
  return as_record(record.default ?? record.brand ?? record)
}

function is_valid_brand(
  candidate: Record<string, unknown> | undefined,
): candidate is Record<string, unknown> {
  return typeof candidate?.name === 'string' && candidate.name.length > 0
}

function extract_brand(mod: unknown): ProphecyBrandLayer | undefined {
  const record = as_record(mod)
  const candidate = record ? pick_brand_export(record) : undefined

  return is_valid_brand(candidate)
    ? (candidate as unknown as ProphecyBrandLayer)
    : undefined
}

const BRAND_FACTORY_KEY = /^create[A-Z].*Brand$/

type _BrandFactory = (options: Record<string, unknown>) => unknown

function find_brand_factory(
  record: Record<string, unknown>,
): _BrandFactory | undefined {
  if (typeof record.createBrand === 'function') {
    return record.createBrand as _BrandFactory
  }
  if (typeof record.default === 'function') {
    return record.default as _BrandFactory
  }
  const entry = Object.entries(record).find(
    ([key, value]) =>
      BRAND_FACTORY_KEY.test(key) && typeof value === 'function',
  )

  return entry ? (entry[1] as _BrandFactory) : undefined
}

function brand_options_of(config: BrandConfig): Record<string, unknown> {
  const { from: _from, ...rest } = config

  return rest
}

function brand_error(
  message: string,
  where: Pick<Diagnostic, 'file' | 'path'>,
): { readonly diagnostics: Diagnostic[] } {
  return { diagnostics: [error(message, where)] }
}

function instantiate_string_brand(
  mod: unknown,
  specifier: string,
  where: Pick<Diagnostic, 'file' | 'path'>,
): {
  readonly brand?: ProphecyBrandLayer
  readonly diagnostics: Diagnostic[]
} {
  const brand = extract_brand(mod)

  return brand
    ? { brand, diagnostics: [] }
    : brand_error(
        `Brand module "${specifier}" does not export a valid ProphecyBrandLayer`,
        where,
      )
}

function instantiate_object_brand(
  mod: unknown,
  input: BrandConfig,
  specifier: string,
  where: Pick<Diagnostic, 'file' | 'path'>,
): {
  readonly brand?: ProphecyBrandLayer
  readonly diagnostics: Diagnostic[]
} {
  const record = as_record(mod)
  const factory = record ? find_brand_factory(record) : undefined

  if (!factory) {
    return brand_error(
      `Brand module "${specifier}" does not export a createBrand factory for object options`,
      where,
    )
  }
  const built = as_record(factory(brand_options_of(input)))

  return is_valid_brand(built)
    ? { brand: built as unknown as ProphecyBrandLayer, diagnostics: [] }
    : brand_error(
        `Brand factory in "${specifier}" did not return a valid ProphecyBrandLayer`,
        where,
      )
}

function instantiate_brand(
  mod: unknown,
  input: ThemeBrand,
  specifier: string,
  where: Pick<Diagnostic, 'file' | 'path'>,
): {
  readonly brand?: ProphecyBrandLayer
  readonly diagnostics: Diagnostic[]
} {
  return typeof input === 'string'
    ? instantiate_string_brand(mod, specifier, where)
    : instantiate_object_brand(mod, input, specifier, where)
}

function dir_of_target(target: string): string | undefined {
  if (!target.startsWith('file:')) return undefined
  return dirname(fileURLToPath(target))
}

export interface LoadedBrand {
  readonly brand?: ProphecyBrandLayer
  /**
   * Directory containing the resolved brand module, used to resolve
   * relative `brand.styles` paths.
   */
  readonly dir?: string
  readonly diagnostics: readonly Diagnostic[]
}

function format_reason(reason: unknown): string {
  return reason instanceof Error ? reason.message : String(reason)
}

function attach_brand_dir(
  result: {
    readonly brand?: ProphecyBrandLayer
    readonly diagnostics: Diagnostic[]
  },
  target: string,
): LoadedBrand {
  return result.brand ? { ...result, dir: dir_of_target(target) } : result
}

/**
 * Dynamically imports a `[theme].brand` module from `root` (supporting both
 * string specifiers and `{ from, ...options }` factory tables), safely
 * turning resolution or contract errors into Prophecy diagnostics.
 */
export async function load_brand_layer(
  root: string,
  input: ThemeBrand,
  config = 'prophecy.toml',
): Promise<LoadedBrand> {
  const where = { file: config, path: 'theme.brand' }
  const specifier = brand_specifier(input) ?? ''

  try {
    const target = resolve_module_specifier(root, specifier)
    const mod: unknown = await import(/* @vite-ignore */ target)

    return attach_brand_dir(
      instantiate_brand(mod, input, specifier, where),
      target,
    )
  } catch (reason) {
    return brand_error(
      `Failed to load brand "${specifier}": ${format_reason(reason)}`,
      where,
    )
  }
}

function merge_fonts(
  user: Spec['theme']['fonts'],
  brand: ProphecyBrandFonts | undefined,
): Spec['theme']['fonts'] {
  if (!brand) return user
  if (!user) return { ...brand }
  return { ...brand, ...user }
}

function merge_footer(
  user: Spec['footer'],
  brand: ProphecyBrandDefaults['footer'],
): Spec['footer'] {
  if (!brand?.note) return user
  if (!user) return { note: brand.note, groups: [] }
  return user.note === undefined ? { ...user, note: brand.note } : user
}

function merge_site_defaults(
  site: Spec['site'],
  defaults: ProphecyBrandDefaults['site'],
): Spec['site'] {
  if (!defaults) return site
  return {
    ...site,
    icon: site.icon ?? defaults.icon,
    logo: site.logo ?? defaults.logo,
  }
}

function merge_theme_defaults(
  theme: Spec['theme'],
  defaults: ProphecyBrandDefaults['theme'],
): Spec['theme'] {
  if (!defaults) return theme
  return {
    ...theme,
    accent: theme.accent ?? defaults.accent,
    accent_dark:
      theme.accent_dark ?? (theme.accent ? undefined : defaults.accentDark),
    fonts: merge_fonts(theme.fonts, defaults.fonts),
  }
}

function merge_head_tags(
  user: Spec['head'],
  brand_head: readonly HeadTag[] | undefined,
): Spec['head'] {
  if (!brand_head?.length) return user
  return [...brand_head, ...user]
}

/**
 * Applies a brand layer's defaults and optional `<head>` tags onto `spec`
 * only where the user did not explicitly configure `site.icon`,
 * `site.logo`, `theme.accent`, `theme.accent_dark`, `theme.fonts`, or
 * `footer.note`. When `theme.accent` is explicitly set without
 * `theme.accent_dark`, the brand's `accentDark` is NOT inherited so CSS
 * `color-mix` derives the dark accent from the user's chosen accent.
 */
export function apply_brand_defaults(
  spec: Spec,
  brand: ProphecyBrandLayer,
): Spec {
  const defaults = brand.defaults ?? {}

  return {
    ...spec,
    site: merge_site_defaults(spec.site, defaults.site),
    theme: merge_theme_defaults(spec.theme, defaults.theme),
    footer: merge_footer(spec.footer, defaults.footer),
    head: merge_head_tags(spec.head, brand.head),
  }
}

/**
 * Resolved static + runtime metadata for a single Prophecy plugin
 * specifier.
 */
export interface ResolvedPluginMeta {
  readonly specifier: string
  readonly dir?: string
  readonly clientEntry?: string
  readonly serverEntry?: string
  readonly styles: readonly string[]
  readonly componentKeys: readonly string[]
  readonly comarkPlugins: readonly ComarkPlugin[]
}

const STYLES_BLOCK_RE = /\bstyles\s*:\s*\[([^\]]*)\]/
const QUOTED_STRING_RE = /['"]([^'"]+)['"]/g
const COMPONENTS_BLOCK_RE = /\bcomponents\s*:\s*\{([^}]*)\}/
const OBJECT_KEY_RE =
  /(?:['"]([^'"]+)['"]|([a-zA-Z_$][a-zA-Z0-9_$-]*))\s*(?=[,:}])/g

function extract_static_styles(source: string): string[] {
  const match = STYLES_BLOCK_RE.exec(source)

  if (!match?.[1]) return []
  return [...match[1].matchAll(QUOTED_STRING_RE)]
    .map((item) => item[1])
    .filter((value): value is string => Boolean(value))
}

function extract_static_component_keys(source: string): string[] {
  const match = COMPONENTS_BLOCK_RE.exec(source)

  if (!match?.[1]) return []
  return [...match[1].matchAll(OBJECT_KEY_RE)]
    .map((item) => item[1] ?? item[2])
    .filter((value): value is string => Boolean(value))
}

async function read_source_safe(
  file: string | undefined,
): Promise<string | undefined> {
  if (!file) return undefined
  try {
    return await readFile(file, 'utf8')
  } catch {
    return undefined
  }
}

function extract_plugin_object(mod: unknown): ProphecyPlugin | undefined {
  const record = as_record(mod)
  const candidate = record
    ? as_record(record.default ?? record.plugin ?? record)
    : undefined

  return is_valid_brand(candidate)
    ? (candidate as unknown as ProphecyPlugin)
    : undefined
}

async function try_import_plugin(
  file: string | undefined,
): Promise<ProphecyPlugin | undefined> {
  if (!file) return undefined
  try {
    const mod: unknown = await import(
      /* @vite-ignore */ pathToFileURL(file).href
    )

    return extract_plugin_object(mod)
  } catch {
    return undefined
  }
}

function is_bare_package(specifier: string): boolean {
  return !is_relative_specifier(specifier)
}

function resolve_subpath_specifier(
  root: string,
  specifier: string,
  subpath: 'client' | 'server',
): { readonly specifier: string; readonly file: string } | undefined {
  if (!is_bare_package(specifier)) return undefined
  const candidate = `${specifier}/${subpath}`
  const file = resolve_bare_file(root, candidate)

  return file ? { specifier: candidate, file } : undefined
}

function resolve_styles_list(
  styles: readonly string[] | undefined,
  base_dir: string | undefined,
  root: string,
): string[] {
  if (!styles?.length) return []
  return styles.map((style) =>
    resolve_from_module_dir(base_dir, root, style),
  )
}

function component_keys_from_plugin(
  plugin: ProphecyPlugin | undefined,
): string[] {
  return plugin?.components ? Object.keys(plugin.components) : []
}

async function inspect_static_fallback(file: string | undefined): Promise<{
  readonly styles: readonly string[]
  readonly componentKeys: readonly string[]
}> {
  const source = await read_source_safe(file)

  if (!source) return { styles: [], componentKeys: [] }
  return {
    styles: extract_static_styles(source),
    componentKeys: extract_static_component_keys(source),
  }
}

function resolve_client_entry(
  root: string,
  specifier: string,
  plugin_dir: string | undefined,
  plugin: ProphecyPlugin | undefined,
  subpath:
    | { readonly specifier: string; readonly file: string }
    | undefined,
): string {
  if (plugin?.client) {
    return resolve_from_module_dir(plugin_dir, root, plugin.client)
  }
  if (subpath) return subpath.specifier
  return resolve_from_module_dir(root, root, specifier)
}

function resolve_server_entry(
  root: string,
  specifier: string,
  plugin_dir: string | undefined,
  plugin: ProphecyPlugin | undefined,
  subpath:
    | { readonly specifier: string; readonly file: string }
    | undefined,
): string {
  if (plugin?.server) {
    return resolve_from_module_dir(plugin_dir, root, plugin.server)
  }
  if (subpath) return subpath.specifier
  return resolve_from_module_dir(root, root, specifier)
}

function pick_plugin_descriptor(
  server_plugin: ProphecyPlugin | undefined,
  main_plugin: ProphecyPlugin | undefined,
): ProphecyPlugin | undefined {
  return main_plugin ?? server_plugin
}

function merge_comark_plugins(
  server_plugin: ProphecyPlugin | undefined,
  main_plugin: ProphecyPlugin | undefined,
): readonly ComarkPlugin[] {
  return server_plugin?.comarkPlugins ?? main_plugin?.comarkPlugins ?? []
}

function detect_plugin_dir(
  main_file: string | undefined,
  client_sub: { readonly file: string } | undefined,
): string | undefined {
  const target = main_file ?? client_sub?.file

  return target ? dirname(target) : undefined
}

async function load_plugin_descriptors(
  main_file: string | undefined,
  client_sub: { readonly file: string } | undefined,
  server_sub: { readonly file: string } | undefined,
): Promise<{
  readonly server: ProphecyPlugin | undefined
  readonly main: ProphecyPlugin | undefined
}> {
  const server = server_sub
    ? await try_import_plugin(server_sub.file)
    : undefined
  const should_try_main = !(client_sub && server_sub)
  const main = should_try_main
    ? await try_import_plugin(main_file)
    : undefined

  return { server, main }
}

function choose_non_empty(
  primary: readonly string[] | undefined,
  fallback: readonly string[],
): readonly string[] {
  return primary && primary.length > 0 ? primary : fallback
}

function resolve_inspect_file(
  client_sub: { readonly file: string } | undefined,
  plugin_dir: string | undefined,
  root: string,
  client_entry: string,
  main_file: string | undefined,
): string | undefined {
  return (
    client_sub?.file ??
    resolve_module_file(plugin_dir ?? root, client_entry) ??
    main_file
  )
}

/**
 * Inspects a plugin specifier from `root` to discover its split
 * `client`/`server` entrypoints, relative stylesheet paths (resolved
 * against the plugin module's directory), MDC component keys, and
 * `comarkPlugins`. Safely handles plugins that import `.svelte` files
 * without crashing Bun outside Vite.
 */
export async function resolve_plugin_meta(
  root: string,
  specifier: string,
): Promise<ResolvedPluginMeta> {
  const client_sub = resolve_subpath_specifier(root, specifier, 'client')
  const server_sub = resolve_subpath_specifier(root, specifier, 'server')
  const main_file = resolve_module_file(root, specifier)
  const plugin_dir = detect_plugin_dir(main_file, client_sub)
  const loaded = await load_plugin_descriptors(
    main_file,
    client_sub,
    server_sub,
  )
  const descriptor = pick_plugin_descriptor(loaded.server, loaded.main)
  const clientEntry = resolve_client_entry(
    root,
    specifier,
    plugin_dir,
    descriptor,
    client_sub,
  )
  const serverEntry = resolve_server_entry(
    root,
    specifier,
    plugin_dir,
    descriptor,
    server_sub,
  )
  const fallback = await inspect_static_fallback(
    resolve_inspect_file(
      client_sub,
      plugin_dir,
      root,
      clientEntry,
      main_file,
    ),
  )
  const raw_styles = choose_non_empty(descriptor?.styles, fallback.styles)
  const keys = choose_non_empty(
    component_keys_from_plugin(descriptor),
    fallback.componentKeys,
  )

  return {
    specifier,
    dir: plugin_dir,
    clientEntry,
    serverEntry,
    styles: resolve_styles_list(raw_styles, plugin_dir, root),
    componentKeys: keys,
    comarkPlugins: merge_comark_plugins(loaded.server, loaded.main),
  }
}

import { existsSync } from 'node:fs'
import { join, relative, resolve as resolve_path, sep } from 'node:path'

import { check_data_refs, collect_site_data } from '#src/data/collect.ts'
import { deep_merge } from '#src/data/resolve.ts'
import { format_diagnostic, has_errors } from '#src/diagnostics.ts'
import type { Diagnostic } from '#src/diagnostics.ts'
import { load_site } from '#src/resolve.ts'
import type { ResolveOptions, Site } from '#src/resolve.ts'
import type { StringCatalog } from '#src/runtime.ts'
import {
  check_strings,
  collect_site_strings,
  extract_strings_from_source,
} from '#src/strings/collect.ts'
import type { DeclaredString } from '#src/strings/collect.ts'

export const VIRTUAL_RUNTIME_ID = 'virtual:prophecy/runtime'
export const VIRTUAL_SERVER_ID = 'virtual:prophecy/server'
export const VIRTUAL_STRINGS_ID = 'virtual:prophecy/strings'

const RESOLVED_RUNTIME_ID = `\0${VIRTUAL_RUNTIME_ID}`
const RESOLVED_SERVER_ID = `\0${VIRTUAL_SERVER_ID}`
const RESOLVED_STRINGS_ID = `\0${VIRTUAL_STRINGS_ID}`

const VIRTUAL_MAP: Readonly<Record<string, string>> = {
  [VIRTUAL_RUNTIME_ID]: RESOLVED_RUNTIME_ID,
  [VIRTUAL_SERVER_ID]: RESOLVED_SERVER_ID,
  [VIRTUAL_STRINGS_ID]: RESOLVED_STRINGS_ID,
}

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
}

interface _WatchServer {
  readonly watcher: {
    add(paths: string | readonly string[]): unknown
    on(event: string, listener: (file: string) => void): unknown
  }
  readonly moduleGraph: {
    invalidateAll(): void
  }
  readonly ws: {
    send(payload: { type: 'full-reload' }): void
  }
}

export interface ProphecyVitePlugin {
  readonly name: string
  resolveId(id: string): string | undefined
  buildStart(): Promise<void>
  load(id: string): Promise<string | undefined>
  transform(code: string, id: string): null
  configureServer(server: _WatchServer): void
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
} from '@ekesti/prophecy/runtime'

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
 * `AsyncLocalStorage`-isolated per-request locale handling.
 */
export function serializeServer(site: Site): string {
  const strings = to_js(extractStrings(site))

  return `import { AsyncLocalStorage } from 'node:async_hooks'
import {
  localeOf as detectLocale,
  lookupString,
  registerRuntime,
} from '@ekesti/prophecy'

${serializeSite(site)}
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

export const handle = ({ event, resolve }) => {
  const locale = detectLocale(
    site.spec.i18n,
    new URL(event.request.url).pathname,
  )
  return storage.run(locale, () =>
    resolve(event, {
      transformPageChunk: ({ html }) =>
        html.replace('%prophecy.lang%', locale),
    }),
  )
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

/**
 * Vite plugin exposing:
 *
 * - `virtual:prophecy/runtime` (isomorphic routing & string runtime)
 * - `virtual:prophecy/server` (server `site` & `AsyncLocalStorage` `handle`)
 * - `virtual:prophecy/strings` (live collected manifest of co-located
 *   `strings(...)` declarations across `src/`)
 *
 * Supports live HMR updates in dev and validates co-located strings and
 * data references during build.
 */
export function prophecy(
  options: ProphecyViteOptions = {},
): ProphecyVitePlugin {
  const root = resolve_path(options.root ?? '.')
  const config = options.config ?? 'prophecy.toml'
  const src_name = options.src ?? 'src'
  const src_dir = join(root, src_name)
  const app_dir = join(root, '.prophecy', 'app')
  const content_targets = [join(root, config), join(root, 'content')]

  let cached_site: Site | undefined
  let by_file = new Map<string, DeclaredString[]>()
  let dev_server: _WatchServer | undefined

  async function ensure_site(): Promise<Site> {
    cached_site ??= await load_site(root, {
      config: options.config,
      drafts: options.drafts,
    })
    return cached_site
  }

  async function refresh_manifest(
    strict: boolean,
  ): Promise<DeclaredString[]> {
    const [site, declared, data_refs] = await Promise.all([
      ensure_site(),
      collect_site_strings(root, src_name),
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

  return {
    name: 'prophecy-site',
    resolveId: (id) => VIRTUAL_MAP[id],
    async buildStart() {
      cached_site = undefined
      await refresh_manifest(dev_server === undefined)
    },
    async load(id) {
      if (id === RESOLVED_STRINGS_ID) {
        return serializeStringsManifest(flatten_manifest(by_file))
      }
      if (id !== RESOLVED_RUNTIME_ID && id !== RESOLVED_SERVER_ID) {
        return undefined
      }
      const site = await ensure_site()

      return id === RESOLVED_RUNTIME_ID
        ? serializeRuntime(site)
        : serializeServer(site)
    },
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
      server.watcher.add(content_targets)

      const reload_content = (file: string): void => {
        if (!is_watched(file, content_targets)) return
        cached_site = undefined
        server.moduleGraph.invalidateAll()
        server.ws.send({ type: 'full-reload' })
      }

      const handle_unlink = (file: string): void => {
        reload_content(file)
        if (is_watched(file, [src_dir])) {
          by_file.delete(relative(root, file))
        }
      }

      server.watcher.on('add', reload_content)
      server.watcher.on('change', reload_content)
      server.watcher.on('unlink', handle_unlink)
    },
  }
}

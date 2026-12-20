import { delocalize_path, locale_chain, path_of } from '#src/i18n.ts'
import type { I18nSpec, Path } from '#src/i18n.ts'
import type { Site } from '#src/resolve.ts'

/**
 * Well-known Svelte context symbol used to share server-loaded plugin page
 * data (`Record<string, unknown>`) with plugin MDC components without
 * coupling Prophecy's core route shell to individual plugins.
 */
export const PROPHECY_PAGE_DATA_KEY = Symbol.for('prophecy:page-data')

export type StringTable = Readonly<Record<string, unknown>>
export type StringCatalog = Readonly<Record<string, StringTable>>

export interface ProphecyRuntime {
  readonly i18n: I18nSpec
  get_locale(): string
  resolve_string(
    path: readonly string[],
    locale: string,
  ): string | undefined
  get_site?(): Site | undefined
}

const FALLBACK_I18N: I18nSpec = {
  default: 'en',
  locales: ['en'],
  fallback: {},
}

let active: ProphecyRuntime | undefined
let active_priority: 'client' | 'server' | undefined

function walk_table(
  table: StringTable | undefined,
  path: readonly string[],
): string | undefined {
  let cursor: unknown = table

  for (const segment of path) {
    if (typeof cursor !== 'object' || cursor === null) return undefined
    cursor = (cursor as Record<string, unknown>)[segment]
  }

  return typeof cursor === 'string' ? cursor : undefined
}

/**
 * Looks up a nested string key in a per-locale catalog following `i18n`'s
 * fallback chain.
 */
export function lookup_string(
  i18n: I18nSpec,
  catalog: StringCatalog,
  path: readonly string[],
  locale: string,
): string | undefined {
  for (const tag of locale_chain(i18n, locale)) {
    const found = walk_table(catalog[tag], path)

    if (found !== undefined) return found
  }

  return undefined
}

/**
 * Registers the active runtime (invoked automatically by
 * `virtual:prophecy/runtime` and `virtual:prophecy/server`). Server
 * runtimes take precedence over client fallbacks during SSR.
 */
export function register_runtime(
  runtime: ProphecyRuntime,
  priority: 'client' | 'server' = 'client',
): void {
  if (priority === 'client' && active_priority === 'server') return
  active = runtime
  active_priority = priority
}

/**
 * Runs a callback with a temporary runtime bound (useful in tests).
 */
export function with_runtime<T>(runtime: ProphecyRuntime, fn: () => T): T {
  const prev = active
  const prev_priority = active_priority

  active = runtime
  active_priority = 'server'
  try {
    return fn()
  } finally {
    active = prev
    active_priority = prev_priority
  }
}

/**
 * The active locale for the current SSR request or browser URL.
 */
export function get_locale(): string {
  return active?.get_locale() ?? FALLBACK_I18N.default
}

/**
 * The active site's i18n configuration.
 */
export function get_i18n(): I18nSpec {
  return active?.i18n ?? FALLBACK_I18N
}

/**
 * The active server `Site` (available on the server when `prophecy()` Vite
 * plugin is enabled).
 */
export function get_site(): Site {
  const site = active?.get_site?.()

  if (!site) {
    throw new Error(
      'Prophecy server runtime is not registered. Export `handle` from `virtual:prophecy/server` in `src/hooks.server.ts`, or pass `site` explicitly via `.from(site, locale)`.',
    )
  }

  return site
}

/**
 * Builds a localized root-relative URL for `slug` in the active (or given)
 * locale.
 */
export function href(slug: string, locale = get_locale()): Path {
  return path_of(get_i18n(), locale, slug)
}

/**
 * Removes any non-default locale prefix from a URL or pathname.
 */
export function delocalize(input: string | Pick<URL, 'pathname'>): string {
  return delocalize_path(get_i18n(), input)
}

/**
 * Resolves a string key path from the active runtime's localized string
 * catalog, returning `undefined` if no override exists.
 */
export function resolve_string(
  path: readonly string[],
  locale = get_locale(),
): string | undefined {
  return active?.resolve_string(path, locale)
}

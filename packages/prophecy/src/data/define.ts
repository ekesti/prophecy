import { require_data } from '#src/data/resolve.ts'
import type { DataSchema } from '#src/data/resolve.ts'
import { localize, path_of } from '#src/i18n.ts'
import type { Path } from '#src/i18n.ts'
import type { Site } from '#src/resolve.ts'
import { get_locale, get_site } from '#src/runtime.ts'
import type { Localized } from '#src/spec/schema.ts'

/**
 * Locale-aware helpers passed to a `data` builder when resolving a
 * structured data file.
 */
export interface DataContext {
  readonly site: Site
  readonly locale: string
  /**
   * Builds a localized URL path for a slug in `locale`.
   */
  path(slug: string): Path
  /**
   * Localizes root-relative links (`/...`) while leaving external URLs
   * (`https://`, `mailto:`, etc.) unchanged.
   */
  href(url: string): string
  /**
   * Resolves an inline `Localized` value in `locale`.
   */
  localize(text: Localized): string
}

/**
 * A declared structured data template bound to `content/_data/<key>.toml` +
 * `content/<locale>/_data/<key>.toml`.
 */
export interface DefinedData<T> {
  readonly key: string
  /**
   * Loads, validates and builds this data record for an explicit `Site` and
   * `locale`.
   */
  from(site: Site, locale: string): T
  /**
   * Loads, validates and builds this data record using the active Prophecy
   * server runtime (and active request locale unless overridden).
   */
  load(locale?: string): T
}

function make_context(site: Site, locale: string): DataContext {
  return {
    site,
    locale,
    path: (slug) => path_of(site.spec, locale, slug),
    href: (url) =>
      url.startsWith('/') ? path_of(site.spec, locale, url.slice(1)) : url,
    localize: (text) => localize(site.spec, text, locale),
  }
}

export function data<T>(key: string, schema: DataSchema<T>): DefinedData<T>
export function data<Raw, T>(
  key: string,
  schema: DataSchema<Raw>,
  build: (raw: Raw, ctx: DataContext) => T,
): DefinedData<T>
/**
 * Declares a typed structured data template backed by
 * `content/_data/<key>.toml` overlaid with
 * `content/<locale>/_data/<key>.toml`.
 */
export function data<Raw, T = Raw>(
  key: string,
  schema: DataSchema<Raw>,
  build?: (raw: Raw, ctx: DataContext) => T,
): DefinedData<T> {
  const from = (site: Site, locale: string): T => {
    const { data: resolved } = require_data(site, locale, key, schema)

    return build
      ? build(resolved, make_context(site, locale))
      : (resolved as unknown as T)
  }

  return {
    key,
    from,
    load: (locale = get_locale()) => from(get_site(), locale),
  }
}

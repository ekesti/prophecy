import type { DataFile, DataRecord } from '#src/data/read.ts'
import { locale_chain } from '#src/i18n.ts'
import type { Site } from '#src/resolve.ts'

/**
 * Minimal validation contract matching Zod schemas (`z.ZodType<T>`) without
 * forcing a specific validator on consumers.
 */
export interface DataSchema<T> {
  safeParse(input: unknown):
    | { readonly success: true; readonly data: T }
    | {
        readonly success: false
        readonly error: {
          readonly issues: readonly {
            readonly path: readonly PropertyKey[]
            readonly message: string
          }[]
        }
      }
}

export interface FoundData<T = DataRecord> {
  readonly key: string
  readonly locale: string
  readonly data: T
  /**
   * True when localized overlays exist for this key, but the requested
   * locale fell back to another locale in its chain.
   */
  readonly fallback: boolean
  /**
   * Files merged in order to produce `data`, relative to the site root.
   */
  readonly sources: readonly string[]
}

export interface DataCoverage {
  readonly locale: string
  readonly translated: number
  readonly total: number
  /**
   * Data keys present in `content/<default>/_data/` but missing in this
   * locale.
   */
  readonly missing: readonly string[]
}

function is_record(value: unknown): value is DataRecord {
  return (
    typeof value === 'object' &&
    value !== null &&
    !Array.isArray(value) &&
    !(value instanceof Date)
  )
}

/**
 * Deep-merges two plain data tables: nested tables merge by key while
 * scalars, dates and arrays replace whole.
 */
export function deep_merge(
  target: DataRecord,
  patch: DataRecord,
): Record<string, unknown> {
  const out: Record<string, unknown> = { ...target }

  for (const [key, value] of Object.entries(patch)) {
    const existing = out[key]

    out[key] =
      is_record(existing) && is_record(value)
        ? deep_merge(existing, value)
        : value
  }

  return out
}

function format_path(path: readonly PropertyKey[]): string {
  return path
    .map((part, index) => {
      if (typeof part === 'number') return `[${part}]`
      return index === 0 ? String(part) : `.${String(part)}`
    })
    .join('')
}

function validate<T>(
  merged: Record<string, unknown>,
  schema: DataSchema<T>,
  key: string,
  locale: string,
): T {
  const parsed = schema.safeParse(merged)

  if (parsed.success) return parsed.data

  const details = parsed.error.issues
    .map(({ path, message }) => {
      const at = format_path(path)

      return at ? `${at}: ${message}` : message
    })
    .join('; ')

  throw new Error(
    `Invalid data "${key}" for locale "${locale}": ${details}`,
  )
}

function layers_of(site: Site, locale: string, key: string): DataFile[] {
  const base = site.data.base.get(key)
  const localized = locale_chain(site.spec, locale)
    .toReversed()
    .map((tag) => site.data.locales.get(tag)?.get(key))
    .filter((file): file is DataFile => file !== undefined)

  return base ? [base, ...localized] : localized
}

function merge_layers(
  layers: readonly DataFile[],
): Record<string, unknown> {
  let merged: Record<string, unknown> = {}

  for (const layer of layers) merged = deep_merge(merged, layer.value)

  return merged
}

function is_fallback(
  site: Site,
  locale: string,
  key: string,
  layers: readonly DataFile[],
): boolean {
  const has_localized = layers.some((layer) => layer.locale !== undefined)
  const own = site.data.locales.get(locale)?.has(key) ?? false

  return has_localized && !own
}

/**
 * Resolves `content/_data/<key>.toml` overlaid with
 * `content/<locale>/_data/<key>.toml` along the locale's fallback chain.
 * Returns `undefined` if no matching data files exist.
 */
export function find_data<T = DataRecord>(
  site: Site,
  locale: string,
  key: string,
  schema?: DataSchema<T>,
): FoundData<T> | undefined {
  const layers = layers_of(site, locale, key)

  if (layers.length === 0) return undefined

  const merged = merge_layers(layers)
  const data = schema
    ? validate(merged, schema, key, locale)
    : (merged as T)

  return {
    key,
    locale,
    data,
    fallback: is_fallback(site, locale, key, layers),
    sources: layers.map(({ file }) => file),
  }
}

/**
 * Like `find_data`, but throws when no data file exists for `key`.
 */
export function require_data<T = DataRecord>(
  site: Site,
  locale: string,
  key: string,
  schema?: DataSchema<T>,
): FoundData<T> {
  const found = find_data(site, locale, key, schema)

  if (!found) {
    throw new Error(`Missing data "${key}" for locale "${locale}"`)
  }

  return found
}

/**
 * Translation progress of `content/<locale>/_data/` overlays against
 * `content/<default>/_data/`. Base-only data files without a default-locale
 * overlay are locale-invariant and excluded.
 */
export function data_coverage(site: Site): DataCoverage[] {
  const { locales, default: base } = site.spec.i18n
  const originals = [
    ...(site.data.locales.get(base)?.keys() ?? []),
  ].toSorted()

  return locales
    .filter((locale) => locale !== base)
    .map((locale) => {
      const own = site.data.locales.get(locale)
      const missing = originals.filter((key) => !own?.has(key))

      return {
        locale,
        translated: originals.length - missing.length,
        total: originals.length,
        missing,
      }
    })
}

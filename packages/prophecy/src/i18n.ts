import type { Localized, Spec } from '#src/spec/schema.ts'

export type I18nSpec = Spec['i18n']
export type SpecLike = Spec | { readonly i18n: I18nSpec }

function read_i18n(source: SpecLike | I18nSpec): I18nSpec {
  return 'i18n' in source ? source.i18n : source
}

function pathname_of(input: string | Pick<URL, 'pathname'>): string {
  return typeof input === 'string' ? input : input.pathname
}

function is_prefixed_locale(i18n: I18nSpec, tag: string): boolean {
  return tag !== i18n.default && i18n.locales.includes(tag)
}

function prefixed_locale(
  i18n: I18nSpec,
  pathname: string,
): string | undefined {
  if (i18n.locales.length <= 1) return undefined

  const [first = ''] = pathname.split('/').filter(Boolean)

  return first && is_prefixed_locale(i18n, first) ? first : undefined
}

/**
 * The locales to try for a page, in order: the locale itself, its
 * fallbacks, then the default locale.
 */
export function locale_chain(
  spec: SpecLike | I18nSpec,
  locale: string,
): string[] {
  const { fallback, default: base } = read_i18n(spec)
  const chain = [locale]
  let next = fallback[locale]

  while (next !== undefined && !chain.includes(next)) {
    chain.push(next)
    next = fallback[next]
  }

  return chain.includes(base) ? chain : [...chain, base]
}

/**
 * Picks the text for a locale, following its fallback chain.
 */
export function localize(
  spec: SpecLike | I18nSpec,
  text: Localized,
  locale: string,
): string {
  if (typeof text === 'string') return text

  const found = locale_chain(spec, locale).find((tag) => tag in text)

  return found === undefined ? '' : (text[found] ?? '')
}

/**
 * A root-relative URL path.
 */
export type Path = `/${string}`

/**
 * The URL path of a slug in a locale; the default locale is unprefixed.
 */
export function path_of(
  spec: SpecLike | I18nSpec,
  locale: string,
  slug: string,
): Path {
  const i18n = read_i18n(spec)
  const prefixed = i18n.locales.length > 1 && locale !== i18n.default
  const clean = slug.replace(/^\/+/, '')
  const parts = [prefixed ? locale : '', clean].filter(Boolean)

  return `/${parts.join('/')}`
}

/**
 * Detects the locale encoded in a URL or pathname, falling back to the
 * default locale when unprefixed.
 */
export function locale_of(
  spec: SpecLike | I18nSpec,
  input: string | Pick<URL, 'pathname'>,
): string {
  const i18n = read_i18n(spec)

  return prefixed_locale(i18n, pathname_of(input)) ?? i18n.default
}

/**
 * Removes any non-default locale prefix from a URL or pathname so SvelteKit
 * routes match against canonical unprefixed paths.
 */
export function delocalize_path(
  spec: SpecLike | I18nSpec,
  input: string | Pick<URL, 'pathname'>,
): string {
  const i18n = read_i18n(spec)
  const pathname = pathname_of(input)
  const prefix = prefixed_locale(i18n, pathname)

  if (!prefix) return pathname || '/'

  const rest = pathname.slice(prefix.length + 1)

  return rest.startsWith('/') ? rest : `/${rest}`
}

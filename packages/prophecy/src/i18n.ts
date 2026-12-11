import type { Localized, Spec } from '#src/spec/schema.ts'

/**
 * The locales to try for a page, in order: the locale itself, its
 * fallbacks, then the default locale.
 */
export function locale_chain(spec: Spec, locale: string): string[] {
  const { fallback, default: base } = spec.i18n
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
  spec: Spec,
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
export function path_of(spec: Spec, locale: string, slug: string): Path {
  const prefixed =
    spec.i18n.locales.length > 1 && locale !== spec.i18n.default
  const parts = [prefixed ? locale : '', slug].filter(Boolean)

  return `/${parts.join('/')}`
}

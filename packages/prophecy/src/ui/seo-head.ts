/**
 * Alternate language link entry for `<link rel="alternate"
 * hreflang="...">`.
 */
export interface SeoAlternate {
  readonly hreflang: string
  readonly href: string
}

/**
 * Icon entry for `<link rel="icon">`.
 */
export interface SeoIcon {
  readonly href: string
  readonly media?: string
  readonly type?: string
}

/**
 * Open Graph metadata fields rendered as `<meta property="og:*">`.
 */
export interface SeoOpenGraph {
  readonly type?: string
  readonly title?: string
  readonly description?: string
  readonly url?: string
  readonly siteName?: string
  readonly locale?: string
  readonly alternateLocales?: readonly string[]
  readonly image?: string
  readonly imageWidth?: number | string
  readonly imageHeight?: number | string
  readonly imageAlt?: string
}

/**
 * Twitter Card metadata fields rendered as `<meta name="twitter:*">`.
 */
export interface SeoTwitter {
  readonly card?: 'summary' | 'summary_large_image'
  readonly title?: string
  readonly description?: string
  readonly image?: string
  readonly imageAlt?: string
  readonly site?: string
}

/**
 * Article timestamp and authorship fields rendered as `<meta
 * property="article:*">`.
 */
export interface SeoArticle {
  readonly publishedTime?: string
  readonly modifiedTime?: string
  readonly author?: string
}

/**
 * Input props accepted by `<SeoHead>`. Only `title` is required; empty or
 * omitted fields are never emitted.
 */
export interface SeoHeadProps {
  readonly title: string
  readonly description?: string
  readonly robots?: string
  readonly generator?: string
  readonly themeColor?: string
  readonly colorScheme?: string
  readonly canonical?: string
  readonly alternates?: readonly SeoAlternate[]
  readonly markdownHref?: string
  readonly rssHref?: string
  readonly icons?: readonly SeoIcon[]
  readonly openGraph?: SeoOpenGraph
  readonly twitter?: SeoTwitter
  readonly article?: SeoArticle
  readonly jsonLd?:
    | Readonly<Record<string, unknown>>
    | readonly Readonly<Record<string, unknown>>[]
}

const JSON_LD_ESCAPES: Readonly<Record<string, string>> = {
  '<': '\\u003c',
  '>': '\\u003e',
  '&': '\\u0026',
  '\u2028': '\\u2028',
  '\u2029': '\\u2029',
}

/**
 * Serializes a JSON-LD payload safely for inline `<script
 * type="application/ld+json">` embedding by escaping `<`, `>`, `&`, and JS
 * line separators.
 */
export function escapeJsonLd(data: unknown): string {
  return JSON.stringify(data).replace(
    /[<>&\u2028\u2029]/g,
    (ch) => JSON_LD_ESCAPES[ch] ?? ch,
  )
}

/**
 * Wraps a JSON-LD payload in an XSS-safe inline script tag string.
 */
export function jsonLdScriptTag(data: SeoHeadProps['jsonLd']): string {
  if (!data) return ''
  const close = `</scr${'ipt>'}`

  return `<script type="application/ld+json">${escapeJsonLd(data)}${close}`
}

import { localize, path_of } from '#src/i18n.ts'
import type { I18nSpec, Path, SpecLike } from '#src/i18n.ts'
import type { Entry, Site } from '#src/resolve.ts'
import type { Icon } from '#src/spec/schema.ts'
import { escapeJsonLd } from '#src/ui/seo-head.ts'

export interface SeoAlternate {
  readonly hreflang: string
  readonly href: string
}

export interface SeoIcon {
  readonly href: string
  readonly media?: string
  readonly type?: string
}

export interface SeoOpenGraph {
  readonly type: string
  readonly title: string
  readonly description?: string
  readonly url?: string
  readonly siteName: string
  readonly locale: string
  readonly alternateLocales: readonly string[]
  readonly image?: string
  readonly imageAlt?: string
}

export interface SeoTwitter {
  readonly card: 'summary' | 'summary_large_image'
  readonly title: string
  readonly description?: string
  readonly image?: string
  readonly imageAlt?: string
  readonly site?: string
}

export interface SeoArticle {
  readonly publishedTime?: string
  readonly modifiedTime?: string
  readonly author?: string
}

export interface SeoBreadcrumb {
  readonly title: string
  readonly href?: string
}

export interface BuildPageSeoOptions {
  readonly locale: string
  readonly fallback?: boolean
  readonly breadcrumbs?: readonly SeoBreadcrumb[]
  readonly isDocs?: boolean
  readonly origin?: string
  readonly path?: string
  readonly title?: string
  readonly description?: string
  readonly image?: string
}

export interface PageSeo {
  readonly title: string
  readonly description?: string
  readonly canonical: string
  readonly robots?: string
  readonly alternates: readonly SeoAlternate[]
  /**
   * Root-relative Markdown twin path (e.g. `"/guides.md"`), safe for
   * same-origin `fetch()` regardless of `site.origin`.
   */
  readonly markdownPath?: string
  /**
   * Canonical Markdown twin URL (absolute when `site.origin` is set,
   * root-relative otherwise), used for `<link rel="alternate"
   * type="text/markdown">` and external AI prompt URLs.
   */
  readonly markdownHref?: string
  readonly rssHref?: string
  readonly colorScheme: string
  readonly openGraph: SeoOpenGraph
  readonly twitter: SeoTwitter
  readonly article?: SeoArticle
  readonly generator: 'Prophecy'
  readonly icons: readonly SeoIcon[]
  readonly jsonLd?: Readonly<Record<string, unknown>>
}

const ABS_URL_RE = /^https?:\/\//i

const ICON_MIME_BY_EXT: Readonly<Record<string, string>> = {
  '.svg': 'image/svg+xml',
  '.png': 'image/png',
  '.ico': 'image/x-icon',
  '.webp': 'image/webp',
}

const DATA_URI_MIME_RE = /^data:([^;,]+)/i

function ext_mime_type(href: string): string | undefined {
  const clean = href.split(/[?#]/)[0]?.toLowerCase() ?? ''
  const dot = clean.lastIndexOf('.')

  return dot === -1 ? undefined : ICON_MIME_BY_EXT[clean.slice(dot)]
}

function icon_mime_type(href: string): string | undefined {
  const data_mime = DATA_URI_MIME_RE.exec(href)?.[1]

  return data_mime ? data_mime.toLowerCase() : ext_mime_type(href)
}

function icon_entry(href: string, media?: string): SeoIcon {
  const type = icon_mime_type(href)

  return {
    href,
    ...(media ? { media } : {}),
    ...(type ? { type } : {}),
  }
}

/**
 * Resolves a root-relative path against `origin`. Returns `path` unchanged
 * when `origin` is unset (never uses SvelteKit's prerender placeholder).
 */
export function absolute_url(
  origin: string | undefined,
  path: string,
): string {
  if (!origin || ABS_URL_RE.test(path)) return path
  const base = origin.replace(/\/+$/, '')
  const suffix = path.startsWith('/') ? path : `/${path}`

  return `${base}${suffix}`
}

/**
 * Deterministic raw Markdown twin path for an entry: `""` -> `/index.md`,
 * `"guides"` -> `/guides.md`, `("zh-Hans", "")` -> `/zh-Hans/index.md`.
 */
export function entry_markdown_path(
  i18n: SpecLike | I18nSpec,
  locale: string,
  slug: string,
): Path {
  const page_path = path_of(i18n, locale, slug)

  if (!slug) {
    return page_path === '/' ? '/index.md' : `${page_path}/index.md`
  }

  return `${page_path}.md`
}

/**
 * Normalizes a Prophecy `Icon` spec into `<link rel="icon">` descriptors.
 * Returns an empty array when neither `[site].icon` nor a brand layer
 * provides a favicon.
 */
export function resolve_icons(icon: Icon | undefined): SeoIcon[] {
  if (!icon) return []
  if (typeof icon === 'string') return [icon_entry(icon)]
  if ('svg' in icon) return [{ href: icon.svg, type: 'image/svg+xml' }]

  return [
    icon_entry(icon.light, '(prefers-color-scheme: light)'),
    icon_entry(icon.dark, '(prefers-color-scheme: dark)'),
  ]
}

/**
 * Formats a BCP 47 locale tag for Open Graph (`zh-Hans` -> `zh_Hans`).
 */
export function normalize_og_locale(bcp47: string): string {
  return bcp47.replaceAll('-', '_')
}

/**
 * Serializes JSON-LD safely for inline `<script
 * type="application/ld+json">`.
 */
export function serialize_json_ld(data: unknown): string {
  return escapeJsonLd(data)
}

function is_indexable_entry(entry: Entry | undefined): entry is Entry {
  return Boolean(
    entry && !entry.frontmatter.draft && !entry.frontmatter.noindex,
  )
}

function real_translations(
  site: Site,
  slug: string,
): readonly { readonly locale: string; readonly entry: Entry }[] {
  return site.spec.i18n.locales.flatMap((locale) => {
    const entry = site.entries.get(locale)?.get(slug)

    return is_indexable_entry(entry) ? [{ locale, entry }] : []
  })
}

function build_alternates(
  site: Site,
  slug: string,
  origin: string | undefined,
): SeoAlternate[] {
  const translations = real_translations(site, slug)

  if (translations.length === 0) return []
  const items: SeoAlternate[] = translations.map(({ locale }) => ({
    hreflang: locale,
    href: absolute_url(origin, path_of(site.spec, locale, slug)),
  }))
  const default_locale = site.spec.i18n.default
  const has_default = translations.some(
    ({ locale }) => locale === default_locale,
  )

  if (has_default) {
    items.push({
      hreflang: 'x-default',
      href: absolute_url(origin, path_of(site.spec, default_locale, slug)),
    })
  }

  return items
}

function resolve_robots(
  site: Site,
  entry: Entry,
  fallback: boolean,
): string | undefined {
  if (entry.frontmatter.draft) return 'noindex, nofollow'
  if (entry.frontmatter.noindex) return 'noindex, follow'
  if (fallback && site.spec.seo.noindex_fallback) return 'noindex, follow'

  return undefined
}

function resolve_cover_image(
  site: Site,
  entry: Entry,
  override: string | undefined,
): string | undefined {
  const { cover, image } = entry.frontmatter

  if (override) return override
  if (image) return image
  if (typeof cover === 'string' && cover.trim()) return cover.trim()
  return site.spec.site.image
}

function optional_record<K extends string, V>(
  key: K,
  value: V | undefined,
): Partial<Record<K, V>> {
  return value === undefined ? {} : ({ [key]: value } as Record<K, V>)
}

function resolve_article(entry: Entry): SeoArticle | undefined {
  const { author, date, updated } = entry.frontmatter
  const modified = entry.lastUpdated ?? updated
  const fields: SeoArticle = {
    ...optional_record('publishedTime', date?.toISOString()),
    ...optional_record('modifiedTime', modified?.toISOString()),
    ...optional_record('author', author),
  }

  return Object.keys(fields).length > 0 ? fields : undefined
}

function compact_record(
  record: Readonly<Record<string, unknown>>,
): Record<string, unknown> {
  return Object.fromEntries(
    Object.entries(record).filter(([, value]) => value !== undefined),
  )
}

function page_schema_type(
  is_docs: boolean,
  article: SeoArticle | undefined,
): string {
  if (is_docs) return 'TechArticle'
  if (article?.publishedTime) return 'Article'
  return 'WebPage'
}

function build_breadcrumb_node(
  breadcrumbs: readonly SeoBreadcrumb[],
  origin: string | undefined,
): Record<string, unknown> {
  return {
    '@type': 'BreadcrumbList',
    'itemListElement': breadcrumbs.map((crumb, index) =>
      compact_record({
        '@type': 'ListItem',
        'position': index + 1,
        'name': crumb.title,
        'item': crumb.href ? absolute_url(origin, crumb.href) : undefined,
      }),
    ),
  }
}

function article_author_node(
  article: SeoArticle | undefined,
): Record<string, unknown> | undefined {
  return article?.author
    ? { '@type': 'Person', 'name': article.author }
    : undefined
}

function build_page_node(params: {
  readonly type: string
  readonly title: string
  readonly canonical: string
  readonly locale: string
  readonly website_id: string
  readonly description?: string
  readonly image?: string
  readonly article?: SeoArticle
}): Record<string, unknown> {
  const { type, title, canonical, locale, website_id, article } = params
  const published = article?.publishedTime
  const modified = article?.modifiedTime ?? published

  return compact_record({
    '@type': type,
    'headline': title,
    'name': title,
    'url': canonical,
    'inLanguage': locale,
    'description': params.description,
    'image': params.image,
    'datePublished': published,
    'dateModified': modified,
    'author': article_author_node(article),
    'isPartOf': { '@id': website_id },
  })
}

function build_json_ld(params: {
  readonly site: Site
  readonly origin?: string
  readonly locale: string
  readonly site_title: string
  readonly site_description?: string
  readonly page_title: string
  readonly description?: string
  readonly canonical: string
  readonly image?: string
  readonly is_docs: boolean
  readonly article?: SeoArticle
  readonly breadcrumbs?: readonly SeoBreadcrumb[]
}): Readonly<Record<string, unknown>> | undefined {
  const { site, origin, locale } = params
  if (!site.spec.seo.json_ld) return undefined

  const home_url = absolute_url(origin, path_of(site.spec, locale, ''))
  const website_id = `${home_url}#website`
  const graph: Record<string, unknown>[] = [
    compact_record({
      '@type': 'WebSite',
      '@id': website_id,
      'name': params.site_title,
      'url': home_url,
      'description': params.site_description,
      'inLanguage': locale,
    }),
    build_page_node({
      type: page_schema_type(params.is_docs, params.article),
      title: params.page_title,
      canonical: params.canonical,
      locale,
      website_id,
      description: params.description,
      image: params.image,
      article: params.article,
    }),
  ]

  if (site.spec.repo) {
    graph.push({
      '@type': 'SoftwareSourceCode',
      'name': params.site_title,
      'codeRepository': site.spec.repo.url,
    })
  }
  if (params.breadcrumbs && params.breadcrumbs.length > 0) {
    graph.push(build_breadcrumb_node(params.breadcrumbs, origin))
  }

  return { '@context': 'https://schema.org', '@graph': graph }
}

function format_document_title(
  page_title: string | undefined,
  site_title: string,
): string {
  return page_title && page_title !== site_title
    ? `${page_title} · ${site_title}`
    : site_title
}

function build_open_graph(params: {
  readonly title: string
  readonly description?: string
  readonly canonical: string
  readonly site_title: string
  readonly locale: string
  readonly alternate_locales: readonly string[]
  readonly image?: string
  readonly image_alt?: string
  readonly is_article: boolean
}): SeoOpenGraph {
  return {
    type: params.is_article ? 'article' : 'website',
    title: params.title,
    ...(params.description ? { description: params.description } : {}),
    url: params.canonical,
    siteName: params.site_title,
    locale: normalize_og_locale(params.locale),
    alternateLocales: params.alternate_locales,
    ...(params.image
      ? { image: params.image, imageAlt: params.image_alt }
      : {}),
  }
}

function build_twitter(params: {
  readonly title: string
  readonly description?: string
  readonly image?: string
  readonly image_alt?: string
  readonly twitter_site?: string
}): SeoTwitter {
  return {
    card: params.image ? 'summary_large_image' : 'summary',
    title: params.title,
    ...(params.description ? { description: params.description } : {}),
    ...(params.image
      ? { image: params.image, imageAlt: params.image_alt }
      : {}),
    ...(params.twitter_site ? { site: params.twitter_site } : {}),
  }
}

function resolve_canonical_path(
  site: Site,
  entry: Entry,
  options: BuildPageSeoOptions,
): string {
  if (options.fallback) return path_of(site.spec, entry.locale, entry.slug)
  return options.path ?? path_of(site.spec, options.locale, entry.slug)
}

function resolve_markdown_path(site: Site, entry: Entry): Path | undefined {
  if (!site.spec.seo.markdown || !is_indexable_entry(entry)) {
    return undefined
  }
  return entry_markdown_path(site.spec, entry.locale, entry.slug)
}

function resolve_color_scheme(
  scheme: Site['spec']['theme']['scheme'],
): string {
  if (scheme === 'light' || scheme === 'dark') return scheme
  return 'light dark'
}

function resolve_rss_href(
  site: Site,
  origin: string | undefined,
): string | undefined {
  if (!site.spec.seo.rss || !origin) return undefined
  return absolute_url(origin, '/feed.xml')
}

function resolve_site_description(
  site: Site,
  locale: string,
): string | undefined {
  const { description } = site.spec.site

  return description ? localize(site.spec, description, locale) : undefined
}

function resolve_social_image(
  site: Site,
  entry: Entry,
  origin: string | undefined,
  override: string | undefined,
): string | undefined {
  const raw = resolve_cover_image(site, entry, override)

  return raw ? absolute_url(origin, raw) : undefined
}

function resolve_alternate_locales(
  site: Site,
  slug: string,
  locale: string,
): string[] {
  return real_translations(site, slug)
    .filter((item) => item.locale !== locale)
    .map((item) => normalize_og_locale(item.locale))
}

interface _SeoMeta {
  readonly site: Site
  readonly entry: Entry
  readonly options: BuildPageSeoOptions
  readonly origin?: string
  readonly site_title: string
  readonly site_description?: string
  readonly page_title?: string
  readonly title: string
  readonly description?: string
  readonly canonical: string
  readonly image?: string
  readonly image_alt?: string
  readonly article?: SeoArticle
}

function resolve_meta_description(
  options: BuildPageSeoOptions,
  entry: Entry,
  site_description: string | undefined,
): string | undefined {
  return (
    options.description ?? entry.frontmatter.description ?? site_description
  )
}

function resolve_image_alt(
  image: string | undefined,
  page_title: string | undefined,
  site_title: string,
): string | undefined {
  return image ? (page_title ?? site_title) : undefined
}

function resolve_seo_meta(
  site: Site,
  entry: Entry,
  options: BuildPageSeoOptions,
): _SeoMeta {
  const { locale } = options
  const origin = options.origin ?? site.spec.site.origin
  const site_title = localize(site.spec, site.spec.site.title, locale)
  const site_description = resolve_site_description(site, locale)
  const page_title = options.title ?? entry.frontmatter.title
  const image = resolve_social_image(site, entry, origin, options.image)

  return {
    site,
    entry,
    options,
    origin,
    site_title,
    site_description,
    page_title,
    title: format_document_title(page_title, site_title),
    description: resolve_meta_description(options, entry, site_description),
    canonical: absolute_url(
      origin,
      resolve_canonical_path(site, entry, options),
    ),
    image,
    image_alt: resolve_image_alt(image, page_title, site_title),
    article: resolve_article(entry),
  }
}

function meta_json_ld(meta: _SeoMeta) {
  return build_json_ld({
    site: meta.site,
    origin: meta.origin,
    locale: meta.options.locale,
    site_title: meta.site_title,
    site_description: meta.site_description,
    page_title: meta.page_title ?? meta.site_title,
    description: meta.description,
    canonical: meta.canonical,
    image: meta.image,
    is_docs: meta.options.isDocs ?? false,
    article: meta.article,
    breadcrumbs: meta.options.breadcrumbs,
  })
}

function resolve_markdown_fields(
  site: Site,
  entry: Entry,
  origin: string | undefined,
): Pick<PageSeo, 'markdownPath' | 'markdownHref'> {
  const markdownPath = resolve_markdown_path(site, entry)

  if (!markdownPath) return {}
  return {
    markdownPath,
    markdownHref: absolute_url(origin, markdownPath),
  }
}

/**
 * Builds complete structured SEO, social, AI-agent, and JSON-LD metadata
 * for a single resolved entry.
 */
export function build_page_seo(
  site: Site,
  entry: Entry,
  options: BuildPageSeoOptions,
): PageSeo {
  const meta = resolve_seo_meta(site, entry, options)
  const { locale, fallback = false, isDocs = false } = options
  const is_article = Boolean(meta.article?.publishedTime) || isDocs

  return {
    title: meta.title,
    ...optional_record('description', meta.description),
    canonical: meta.canonical,
    ...optional_record('robots', resolve_robots(site, entry, fallback)),
    alternates: build_alternates(site, entry.slug, meta.origin),
    ...resolve_markdown_fields(site, entry, meta.origin),
    ...optional_record('rssHref', resolve_rss_href(site, meta.origin)),
    colorScheme: resolve_color_scheme(site.spec.theme.scheme),
    openGraph: build_open_graph({
      title: meta.title,
      description: meta.description,
      canonical: meta.canonical,
      site_title: meta.site_title,
      locale,
      alternate_locales: resolve_alternate_locales(
        site,
        entry.slug,
        locale,
      ),
      image: meta.image,
      image_alt: meta.image_alt,
      is_article,
    }),
    twitter: build_twitter({
      title: meta.title,
      description: meta.description,
      image: meta.image,
      image_alt: meta.image_alt,
      twitter_site: site.spec.site.twitter,
    }),
    ...optional_record('article', meta.article),
    generator: 'Prophecy',
    icons: resolve_icons(site.spec.site.icon),
    ...optional_record('jsonLd', meta_json_ld(meta)),
  }
}

import { readFile } from 'node:fs/promises'

import type { NavNode } from '#src/content/tree.ts'
import { preprocess_markdown } from '#src/docs/markdown.ts'
import { delocalize_path, locale_of, localize, path_of } from '#src/i18n.ts'
import type { Entry, Site } from '#src/resolve.ts'
import { absolute_url, entry_markdown_path } from '#src/seo.ts'

const XML_ESCAPE: Readonly<Record<string, string>> = {
  '&': '&amp;',
  '<': '&lt;',
  '>': '&gt;',
  '"': '&quot;',
  "'": '&apos;',
}

const TOML_FRONTMATTER_RE =
  /^\+\+\+[ \t]*\r?\n[\s\S]*?\r?\n\+\+\+[ \t]*(?:\r?\n|$)/
const FIRST_H1_RE = /^[ \t]{0,3}#[ \t]+/m

function escape_xml(value: string): string {
  return value.replace(/[&<>"']/g, (ch) => XML_ESCAPE[ch] ?? ch)
}

function is_public_entry(entry: Entry | undefined): entry is Entry {
  return Boolean(
    entry && !entry.frontmatter.draft && !entry.frontmatter.noindex,
  )
}

function iso_date(date: Date): string {
  return date.toISOString().slice(0, 10)
}

function entry_lastmod(entry: Entry): string | undefined {
  const value =
    entry.lastUpdated ?? entry.frontmatter.updated ?? entry.frontmatter.date

  return value ? iso_date(value) : undefined
}

function strip_toml_frontmatter(raw: string): string {
  return raw.startsWith('+++') ? raw.replace(TOML_FRONTMATTER_RE, '') : raw
}

function has_leading_h1(body: string): boolean {
  const first_line = body.trimStart().split(/\r?\n/, 1)[0] ?? ''

  return FIRST_H1_RE.test(first_line)
}

function ordered_keys_from_tree(node: NavNode): string[] {
  const keys = node.key ? [node.key] : []

  return [
    ...keys,
    ...node.children.flatMap((child) => ordered_keys_from_tree(child)),
  ]
}

function collection_title(site: Site, id: string, locale: string): string {
  const spec = site.spec.collections[id]

  if (spec?.title) return localize(site.spec, spec.title, locale)
  return `${id[0]?.toUpperCase() ?? ''}${id.slice(1)}`
}

function index_by_key(entries: readonly Entry[]): Map<string, Entry> {
  return new Map(entries.map((entry) => [entry.key, entry]))
}

function entries_in_collection(
  site: Site,
  id: string,
  by_key: ReadonlyMap<string, Entry>,
): Entry[] {
  const collection = site.collections.find((item) => item.id === id)

  if (!collection) return []
  return ordered_keys_from_tree(collection.tree)
    .map((key) => by_key.get(key))
    .filter((entry): entry is Entry => is_public_entry(entry))
}

function grouped_default_entries(site: Site): {
  readonly root: readonly Entry[]
  readonly groups: readonly {
    readonly id: string
    readonly title: string
    readonly entries: readonly Entry[]
  }[]
} {
  const locale = site.spec.i18n.default
  const all = [...(site.entries.get(locale)?.values() ?? [])].filter(
    (entry) => is_public_entry(entry),
  )
  const by_key = index_by_key(all)
  const seen = new Set<string>()
  const groups = site.collections.flatMap((collection) => {
    const entries = entries_in_collection(site, collection.id, by_key)

    for (const entry of entries) seen.add(entry.key)
    return entries.length > 0
      ? [
          {
            id: collection.id,
            title: collection_title(site, collection.id, locale),
            entries,
          },
        ]
      : []
  })
  const root = all
    .filter((entry) => !seen.has(entry.key))
    .toSorted((a, b) => a.slug.localeCompare(b.slug))

  return { root, groups }
}

function ordered_default_entries(site: Site): Entry[] {
  const { root, groups } = grouped_default_entries(site)

  return [...root, ...groups.flatMap((group) => group.entries)]
}

function sitemap_alternates(
  site: Site,
  slug: string,
  origin: string,
): string[] {
  const { locales, default: base } = site.spec.i18n
  const present = locales.filter((tag) =>
    is_public_entry(site.entries.get(tag)?.get(slug)),
  )

  if (present.length <= 1) return []
  const links = present.map((tag) => {
    const href = escape_xml(
      absolute_url(origin, path_of(site.spec, tag, slug)),
    )

    return `    <xhtml:link rel="alternate" hreflang="${escape_xml(tag)}" href="${href}" />`
  })

  if (present.includes(base)) {
    const href = escape_xml(
      absolute_url(origin, path_of(site.spec, base, slug)),
    )

    links.push(
      `    <xhtml:link rel="alternate" hreflang="x-default" href="${href}" />`,
    )
  }

  return links
}

function sitemap_url_block(
  site: Site,
  entry: Entry,
  origin: string,
): string {
  const loc = escape_xml(
    absolute_url(origin, path_of(site.spec, entry.locale, entry.slug)),
  )
  const lastmod = entry_lastmod(entry)
  const alternates = sitemap_alternates(site, entry.slug, origin)

  return [
    '  <url>',
    `    <loc>${loc}</loc>`,
    ...(lastmod ? [`    <lastmod>${lastmod}</lastmod>`] : []),
    ...alternates,
    '  </url>',
  ].join('\n')
}

/**
 * Generates multilingual `sitemap.xml` containing strictly real, non-draft,
 * non-`noindex` entries with `hreflang` + `x-default` links. Returns
 * `undefined` when `site.origin` is unset or `seo.sitemap` is disabled.
 */
export function render_sitemap_xml(site: Site): string | undefined {
  const { origin } = site.spec.site

  if (!origin || !site.spec.seo.sitemap) return undefined
  const entries = site.spec.i18n.locales.flatMap((locale) =>
    [...(site.entries.get(locale)?.values() ?? [])]
      .filter((entry) => is_public_entry(entry))
      .toSorted((a, b) => a.slug.localeCompare(b.slug)),
  )
  const body = entries
    .map((entry) => sitemap_url_block(site, entry, origin))
    .join('\n')

  return [
    '<?xml version="1.0" encoding="UTF-8"?>',
    '<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9" xmlns:xhtml="http://www.w3.org/1999/xhtml">',
    ...(body ? [body] : []),
    '</urlset>',
    '',
  ].join('\n')
}

/**
 * Generates `robots.txt`. AI retrieval bots are allowed by default; adds
 * `Sitemap:` when `site.origin` and `seo.sitemap` are enabled.
 */
export function render_robots_txt(site: Site): string | undefined {
  if (!site.spec.seo.robots) return undefined
  const lines = ['User-agent: *', 'Allow: /']
  const { origin } = site.spec.site

  if (origin && site.spec.seo.sitemap) {
    lines.push('', `Sitemap: ${absolute_url(origin, '/sitemap.xml')}`)
  }

  return `${lines.join('\n')}\n`
}

interface _LlmsLabels {
  readonly fullDocs: string
  readonly pages: string
  readonly translations: string
  readonly home: string
  readonly pageCount: (count: number) => string
}

const ENGLISH_LLMS_LABELS: _LlmsLabels = {
  fullDocs: 'Full documentation (llms-full.txt)',
  pages: 'Pages',
  translations: 'Translations',
  home: 'Home',
  pageCount: (count) => `${count} pages`,
}

const LOCALIZED_LLMS_LABELS: Readonly<Record<string, _LlmsLabels>> = {
  'en': ENGLISH_LLMS_LABELS,
  'zh-hans': {
    fullDocs: '完整文档 (llms-full.txt)',
    pages: '页面',
    translations: '翻译',
    home: '首页',
    pageCount: (count) => `${count} 页`,
  },
  'zh-hant': {
    fullDocs: '完整文件 (llms-full.txt)',
    pages: '頁面',
    translations: '翻譯',
    home: '首頁',
    pageCount: (count) => `${count} 頁`,
  },
  'zh': {
    fullDocs: '完整文档 (llms-full.txt)',
    pages: '页面',
    translations: '翻译',
    home: '首页',
    pageCount: (count) => `${count} 页`,
  },
  'ja': {
    fullDocs: 'ドキュメント全文 (llms-full.txt)',
    pages: 'ページ',
    translations: '翻訳',
    home: 'ホーム',
    pageCount: (count) => `${count} ページ`,
  },
  'ko': {
    fullDocs: '전체 문서 (llms-full.txt)',
    pages: '페이지',
    translations: '번역',
    home: '홈',
    pageCount: (count) => `${count} 페이지`,
  },
}

function llms_labels(locale: string, site_title: string): _LlmsLabels {
  const lower = locale.toLowerCase()
  const exact = LOCALIZED_LLMS_LABELS[lower]

  if (exact) return exact
  const lang = lower.split('-')[0] ?? ''
  const by_lang = LOCALIZED_LLMS_LABELS[lang]

  if (by_lang) return by_lang
  return {
    fullDocs: 'llms-full.txt',
    pages: site_title,
    translations: 'i18n',
    home: site_title,
    pageCount: (count) => `${count}`,
  }
}

function llms_link_line(
  site: Site,
  entry: Entry,
  labels: _LlmsLabels,
): string {
  const { origin } = site.spec.site
  const title = entry.frontmatter.title ?? (entry.slug || labels.home)
  const raw_path = site.spec.seo.markdown
    ? entry_markdown_path(site.spec, entry.locale, entry.slug)
    : path_of(site.spec, entry.locale, entry.slug)
  const href = absolute_url(origin, raw_path)
  const { description } = entry.frontmatter

  return description
    ? `- [${title}](${href}): ${description}`
    : `- [${title}](${href})`
}

function translation_summary_line(
  site: Site,
  tag: string,
  labels: _LlmsLabels,
): string | undefined {
  const count = [...(site.entries.get(tag)?.values() ?? [])].filter(
    (item) => is_public_entry(item),
  ).length

  if (count === 0) return undefined
  const href = absolute_url(
    site.spec.site.origin,
    path_of(site.spec, tag, ''),
  )

  return `- [${tag}](${href}): ${labels.pageCount(count)}`
}

function locale_summary_section(site: Site, labels: _LlmsLabels): string[] {
  const { locales, default: base } = site.spec.i18n
  const items = locales
    .filter((tag) => tag !== base)
    .flatMap((tag) => {
      const line = translation_summary_line(site, tag, labels)

      return line ? [line] : []
    })

  return items.length > 0
    ? [`## ${labels.translations}`, '', ...items, '']
    : []
}

function llms_section(
  site: Site,
  heading: string,
  entries: readonly Entry[],
  labels: _LlmsLabels,
): string[] {
  if (entries.length === 0) return []

  return [
    `## ${heading}`,
    '',
    ...entries.map((entry) => llms_link_line(site, entry, labels)),
    '',
  ]
}

function localized_site_description(
  site: Site,
  locale: string,
): string | undefined {
  const { description } = site.spec.site

  return description ? localize(site.spec, description, locale) : undefined
}

/**
 * Generates `llms.txt` following the llmstxt.org format, localizing section
 * labels for the site's default locale.
 */
export function render_llms_txt(site: Site): string | undefined {
  if (!site.spec.seo.llms) return undefined
  const base = site.spec.i18n.default
  const { origin } = site.spec.site
  const title = localize(site.spec, site.spec.site.title, base)
  const labels = llms_labels(base, title)
  const description = localized_site_description(site, base)
  const { root, groups } = grouped_default_entries(site)
  const intro = description
    ? [`# ${title}`, '', `> ${description}`]
    : [`# ${title}`]
  const lines = [
    ...intro,
    '',
    `- [${labels.fullDocs}](${absolute_url(origin, '/llms-full.txt')})`,
    '',
    ...llms_section(site, labels.pages, root, labels),
    ...groups.flatMap((group) =>
      llms_section(site, group.title, group.entries, labels),
    ),
    ...locale_summary_section(site, labels),
  ]

  return `${lines.join('\n').trimEnd()}\n`
}

/**
 * Renders a single entry as clean standalone `text/markdown; charset=utf-8`
 * by stripping TOML frontmatter and adding a title/description header when
 * the body does not already begin with an `# H1`.
 */
export function render_entry_markdown(
  site: Site,
  entry: Entry,
  raw: string,
): string {
  const { origin } = site.spec.site
  const body = strip_toml_frontmatter(raw).trim()
  const url = absolute_url(
    origin,
    path_of(site.spec, entry.locale, entry.slug),
  )
  const header: string[] = []

  if (entry.frontmatter.title && !has_leading_h1(body)) {
    header.push(`# ${entry.frontmatter.title}`)
  }
  if (entry.frontmatter.description) {
    header.push(`> ${entry.frontmatter.description}`)
  }
  header.push(`Source: ${url}`)

  return body
    ? `${header.join('\n\n')}\n\n${body}\n`
    : `${header.join('\n\n')}\n`
}

/**
 * Generates `llms-full.txt`: concatenated clean Markdown corpus of default
 * locale public entries in logical collection order.
 */
export async function render_llms_full_txt(
  site: Site,
  read_body: (entry: Entry) => Promise<string>,
): Promise<string | undefined> {
  if (!site.spec.seo.llms) return undefined
  const base = site.spec.i18n.default
  const title = localize(site.spec, site.spec.site.title, base)
  const description = site.spec.site.description
    ? localize(site.spec, site.spec.site.description, base)
    : undefined
  const entries = ordered_default_entries(site)
  const sections = await Promise.all(
    entries.map(async (entry) =>
      render_entry_markdown(site, entry, await read_body(entry)),
    ),
  )
  const intro = [`# ${title}`, ...(description ? [`> ${description}`] : [])]

  return `${[intro.join('\n\n'), ...sections].join('\n\n---\n\n').trimEnd()}\n`
}

function rss_entry_title(entry: Entry): string {
  return entry.frontmatter.title ?? (entry.slug || 'Home')
}

function rss_item(site: Site, entry: Entry, origin: string): string {
  const link = escape_xml(
    absolute_url(origin, path_of(site.spec, entry.locale, entry.slug)),
  )
  const { date, description } = entry.frontmatter
  const extra = [
    ...(description
      ? [`      <description>${escape_xml(description)}</description>`]
      : []),
    ...(date ? [`      <pubDate>${date.toUTCString()}</pubDate>`] : []),
  ]

  return [
    '    <item>',
    `      <title>${escape_xml(rss_entry_title(entry))}</title>`,
    `      <link>${link}</link>`,
    `      <guid isPermaLink="true">${link}</guid>`,
    ...extra,
    '    </item>',
  ].join('\n')
}

function is_dated_public_entry(entry: Entry): boolean {
  return is_public_entry(entry) && entry.frontmatter.date !== undefined
}

function entry_time(entry: Entry): number {
  return entry.frontmatter.date?.getTime() ?? 0
}

function rss_items(site: Site, base: string, origin: string): string[] {
  return [...(site.entries.get(base)?.values() ?? [])]
    .filter(is_dated_public_entry)
    .toSorted((a, b) => entry_time(b) - entry_time(a))
    .map((entry) => rss_item(site, entry, origin))
}

/**
 * Generates RSS 2.0 XML for dated non-draft, non-`noindex` entries in the
 * default locale (newest first). Returns `undefined` when `site.origin` is
 * unset or `seo.rss` is disabled.
 */
export function render_rss_feed(site: Site): string | undefined {
  const { origin } = site.spec.site

  if (!origin || !site.spec.seo.rss) return undefined
  const base = site.spec.i18n.default
  const title = localize(site.spec, site.spec.site.title, base)
  const description = localized_site_description(site, base) ?? title
  const link = escape_xml(
    absolute_url(origin, path_of(site.spec, base, '')),
  )

  return [
    '<?xml version="1.0" encoding="UTF-8"?>',
    '<rss version="2.0">',
    '  <channel>',
    `    <title>${escape_xml(title)}</title>`,
    `    <link>${link}</link>`,
    `    <description>${escape_xml(description)}</description>`,
    `    <language>${escape_xml(base)}</language>`,
    ...rss_items(site, base, origin),
    '  </channel>',
    '</rss>',
    '',
  ].join('\n')
}

interface _MediaRange {
  readonly type: string
  readonly q: number
  readonly index: number
}

function clamp_quality(raw: string | undefined): number {
  const value = Number(raw)

  return Number.isFinite(value) && value >= 0 ? Math.min(value, 1) : 0
}

function parse_quality(params: readonly string[]): number {
  const q_param = params
    .map((part) => part.split('=').map((token) => token.trim()))
    .find(([key]) => key?.toLowerCase() === 'q')

  return q_param ? clamp_quality(q_param[1]) : 1
}

function parse_accept_ranges(header: string): _MediaRange[] {
  return header
    .split(',')
    .map((item, index) => {
      const [raw_type = '', ...params] = item.trim().split(';')

      return {
        type: raw_type.trim().toLowerCase(),
        q: parse_quality(params),
        index,
      }
    })
    .filter(({ type }) => type.length > 0)
}

function best_range(
  ranges: readonly _MediaRange[],
  types: ReadonlySet<string>,
): _MediaRange | undefined {
  let best: _MediaRange | undefined

  for (const range of ranges) {
    if (!types.has(range.type)) continue
    if (!best || range.q > best.q) best = range
  }

  return best
}

const MARKDOWN_MEDIA_TYPES = new Set(['text/markdown', 'text/x-markdown'])
const HTML_MEDIA_TYPES = new Set(['text/html', 'application/xhtml+xml'])

function beats_html(
  md: _MediaRange,
  html: _MediaRange | undefined,
): boolean {
  if (!html || html.q <= 0) return true
  return md.q === html.q ? md.index < html.index : md.q > html.q
}

/**
 * Returns true when an HTTP `Accept` header explicitly requests Markdown
 * with priority over HTML (`Accept: text/markdown`).
 */
export function prefers_markdown(
  accept: string | null | undefined,
): boolean {
  if (!accept) return false
  const ranges = parse_accept_ranges(accept)
  const md = best_range(ranges, MARKDOWN_MEDIA_TYPES)

  return (
    md !== undefined &&
    md.q > 0 &&
    beats_html(md, best_range(ranges, HTML_MEDIA_TYPES))
  )
}

const SPECIAL_ROUTE_EXT =
  /\.(?:md|xml|txt|json|ico|svg|png|jpe?g|webp|avif|gif|pdf|css|js)$/i

function is_negotiable_path(site: Site, pathname: string): boolean {
  if (pathname.startsWith('/_app/') || site.assets.has(pathname)) {
    return false
  }
  return !SPECIAL_ROUTE_EXT.test(pathname)
}

function wants_markdown_request(
  site: Site,
  request: Pick<Request, 'method' | 'headers'>,
): boolean {
  return (
    site.spec.seo.markdown &&
    (request.method === 'GET' || request.method === 'HEAD') &&
    prefers_markdown(request.headers.get('accept'))
  )
}

/**
 * Stable map key for pre-rendered Markdown entries (`"<locale>:<slug>"`).
 */
export function markdown_entry_key(locale: string, slug: string): string {
  return `${locale}:${slug}`
}

function resolve_public_markdown_entry(
  site: Site,
  pathname: string,
): Entry | undefined {
  if (!is_negotiable_path(site, pathname)) return undefined
  const locale = locale_of(site.spec, pathname)
  const slug = delocalize_path(site.spec, pathname).replace(
    /^\/+|\/+$/g,
    '',
  )
  const entry = site.entries.get(locale)?.get(slug)

  return is_public_entry(entry) ? entry : undefined
}

/**
 * Returns true when `pathname` resolves to a public entry eligible for
 * `Accept: text/markdown` content negotiation (meaning HTML responses must
 * carry `Vary: Accept`).
 */
export function is_negotiable_markdown_path(
  site: Site,
  pathname: string,
): boolean {
  return (
    site.spec.seo.markdown &&
    resolve_public_markdown_entry(site, pathname) !== undefined
  )
}

function vary_has_accept(header: string): boolean {
  return header.split(',').some((token) => {
    const value = token.trim().toLowerCase()

    return value === 'accept' || value === '*'
  })
}

/**
 * Ensures an HTTP `Response` carries `Accept` in its `Vary` header without
 * clobbering existing `Vary` directives or mutating immutable responses.
 */
export function append_vary_accept(response: Response): Response {
  const existing = response.headers.get('vary')

  if (existing && vary_has_accept(existing)) return response
  const next_vary = existing ? `${existing}, Accept` : 'Accept'
  const headers = new Headers(response.headers)

  headers.set('vary', next_vary)
  return new Response(response.body, {
    status: response.status,
    statusText: response.statusText,
    headers,
  })
}

async function read_preprocessed_entry(
  site: Site,
  entry: Entry,
): Promise<string> {
  const raw = await readFile(entry.absolute, 'utf8')
  const preprocessed = await preprocess_markdown(raw, {
    file: entry.file,
    root: site.root,
    vars: site.spec.vars,
  })

  return render_entry_markdown(site, entry, preprocessed)
}

/**
 * Preprocesses and renders all public entries in `site` into an in-memory
 * map keyed by `markdown_entry_key(locale, slug)` for zero-disk SSR
 * `Accept: text/markdown` serving.
 */
export async function build_markdown_pages(
  site: Site,
): Promise<Map<string, string>> {
  if (!site.spec.seo.markdown) return new Map()
  const entries = [...site.entries.values()]
    .flatMap((slugs) => [...slugs.values()])
    .filter((entry) => is_public_entry(entry))
  const rendered = await Promise.all(
    entries.map(
      async (entry) =>
        [
          markdown_entry_key(entry.locale, entry.slug),
          await read_preprocessed_entry(site, entry),
        ] as const,
    ),
  )

  return new Map(rendered)
}

export interface NegotiateMarkdownOptions {
  /**
   * Optional build-time map of pre-rendered Markdown documents keyed by
   * `markdown_entry_key(locale, slug)`. When provided, disk reads via
   * `entry.absolute` are never attempted.
   */
  readonly markdownPages?: ReadonlyMap<string, string>
}

async function resolve_markdown_body(
  site: Site,
  entry: Entry,
  options: NegotiateMarkdownOptions | undefined,
): Promise<string | undefined> {
  if (options?.markdownPages) {
    return options.markdownPages.get(
      markdown_entry_key(entry.locale, entry.slug),
    )
  }
  return read_preprocessed_entry(site, entry)
}

/**
 * Handles `Accept: text/markdown` content negotiation for public entries
 * (exact locale match, matching `[...path].md/+server.ts`) when
 * `seo.markdown` is enabled, returning a Markdown `Response` with `Vary:
 * Accept` or `undefined` to continue normal HTML rendering.
 */
export async function negotiate_markdown_response(
  site: Site,
  request: Pick<Request, 'method' | 'url' | 'headers'>,
  options?: NegotiateMarkdownOptions,
): Promise<Response | undefined> {
  if (!wants_markdown_request(site, request)) return undefined

  const entry = resolve_public_markdown_entry(
    site,
    new URL(request.url).pathname,
  )

  if (!entry) return undefined

  const rendered = await resolve_markdown_body(site, entry, options)

  if (rendered === undefined) return undefined
  const body = request.method === 'HEAD' ? null : rendered

  return new Response(body, {
    headers: {
      'content-type': 'text/markdown; charset=utf-8',
      'vary': 'Accept',
    },
  })
}

import { readFile } from 'node:fs/promises'

import {
  entry as findEntry,
  locale as getLocale,
  path as pathOf,
} from '@ekesti/prophecy'
import type { Entry, SeoBreadcrumb, TocItem } from '@ekesti/prophecy'
import {
  buildDocsPageMeta,
  buildPageSeo,
  docsCollectionOptions,
  findFolderRedirect,
  isDocsEntry,
  isLandingEntry,
  isPageEntry,
  parseDocMarkdown,
  parseMarkdown,
  resolveRelativeAssetUrl,
} from '@ekesti/prophecy/internal'
import { error, redirect } from '@sveltejs/kit'
import {
  comarkPlugins,
  loadPluginPageData,
} from 'virtual:prophecy/plugins/server'
import { site } from 'virtual:prophecy/server'

export const prerender = true

function toc_depth_of(toc: boolean | { readonly depth: number }): number {
  return typeof toc === 'object' ? toc.depth : 3
}

function base_payload(slug: string, entry: Entry, fallback: boolean) {
  const { locales } = site.spec.i18n

  return {
    slug,
    fallback,
    frontmatter: entry.frontmatter,
    lastUpdated: entry.lastUpdated?.toISOString(),
    languages: locales.map((tag) => ({
      locale: tag,
      href: pathOf(site.spec, tag, slug),
    })),
    originalHref: fallback
      ? pathOf(site.spec, entry.locale, slug)
      : undefined,
  }
}

function find_collection(id: string | undefined) {
  return id ? site.collections.find((item) => item.id === id) : undefined
}

function site_has_slug(): ((slug: string) => boolean) | undefined {
  const baseEntries = site.entries.get(site.spec.i18n.default)

  return baseEntries ? (target) => baseEntries.has(target) : undefined
}

function asset_resolver(
  entry: Entry,
  locale: string,
): (rel: string) => string | undefined {
  return (rel) =>
    resolveRelativeAssetUrl(
      site.assets,
      entry.key,
      locale,
      site.spec.i18n.default,
      rel,
    )
}

function should_show_toc(entry: Entry, collectionToc: unknown): boolean {
  return entry.frontmatter.toc !== false && collectionToc !== false
}

function image_of(entry: Entry): string | undefined {
  const { image, cover } = entry.frontmatter

  if (typeof image === 'string') return image
  return typeof cover === 'string' ? cover : undefined
}

function page_seo(
  entry: Entry,
  locale: string,
  fallback: boolean,
  title: string | undefined,
  description: string | undefined,
  isDocs: boolean,
  breadcrumbs?: readonly SeoBreadcrumb[],
) {
  return buildPageSeo(site, entry, {
    locale,
    fallback,
    title,
    description,
    image: image_of(entry),
    breadcrumbs,
    isDocs,
  })
}

function resolved_toc_depth(
  entry: Entry,
  collectionToc: boolean | { readonly depth: number },
): number {
  return toc_depth_of(entry.frontmatter.toc ?? collectionToc)
}

async function load_docs_page(
  slug: string,
  entry: Entry,
  fallback: boolean,
  locale: string,
  raw: string,
) {
  const collection = find_collection(entry.collection)
  const docsOptions = docsCollectionOptions(collection)
  const showToc = should_show_toc(entry, docsOptions.toc)
  const parsed = await parseDocMarkdown(raw, {
    key: entry.key,
    collection: entry.collection,
    mounted: Boolean(collection?.spec.source),
    file: entry.file,
    locale,
    i18n: site.spec.i18n,
    repo: site.spec.repo,
    hasSlug: site_has_slug(),
    tocDepth: resolved_toc_depth(entry, docsOptions.toc),
    stripLeadingH1: true,
    vars: site.spec.vars,
    root: site.root,
    comarkPlugins,
    resolveAsset: asset_resolver(entry, locale),
  })
  const docsMeta = buildDocsPageMeta(site, entry, locale)
  const pluginData = await loadPluginPageData({
    root: site.root,
    site,
    locale,
    entry,
    document: parsed.document,
  })
  const title = entry.frontmatter.title ?? parsed.title
  const metaDescription =
    entry.frontmatter.description ?? parsed.description
  const seo = page_seo(
    entry,
    locale,
    fallback,
    title,
    metaDescription,
    true,
    docsMeta.breadcrumbs,
  )

  return {
    ...base_payload(slug, entry, fallback),
    document: parsed.document,
    title,
    description: entry.frontmatter.description,
    seo,
    isDocs: true as const,
    isLanding: false as const,
    isPage: false as const,
    toc: showToc ? parsed.toc : ([] as readonly TocItem[]),
    showToc,
    aiActions: docsOptions.ai_actions,
    imageZoom: docsOptions.image_zoom,
    docsMeta,
    docsOptions,
    pluginData,
  }
}

async function load_standalone_page(
  slug: string,
  entry: Entry,
  fallback: boolean,
  locale: string,
  raw: string,
  kind: 'landing' | 'page',
) {
  const parsed = await parseDocMarkdown(raw, {
    key: entry.key,
    collection: entry.collection,
    mounted: false,
    file: entry.file,
    locale,
    i18n: site.spec.i18n,
    repo: site.spec.repo,
    hasSlug: site_has_slug(),
    tocDepth: kind === 'page' ? 3 : 2,
    stripLeadingH1: false,
    vars: site.spec.vars,
    root: site.root,
    comarkPlugins,
    resolveAsset: asset_resolver(entry, locale),
  })
  const title = entry.frontmatter.title ?? parsed.title
  const metaDescription =
    entry.frontmatter.description ?? parsed.description
  const seo = page_seo(
    entry,
    locale,
    fallback,
    title,
    metaDescription,
    false,
  )
  const pluginData = await loadPluginPageData({
    root: site.root,
    site,
    locale,
    entry,
    document: parsed.document,
  })

  return {
    ...base_payload(slug, entry, fallback),
    document: parsed.document,
    title,
    description: entry.frontmatter.description,
    seo,
    isDocs: false as const,
    isLanding: kind === 'landing',
    isPage: kind === 'page',
    toc: [] as readonly TocItem[],
    showToc: false,
    aiActions: false,
    imageZoom: true,
    docsMeta: undefined,
    docsOptions: undefined,
    pluginData,
  }
}

async function load_plain_page(
  slug: string,
  entry: Entry,
  fallback: boolean,
  locale: string,
  raw: string,
) {
  const document = await parseMarkdown(raw, { plugins: comarkPlugins })
  const seo = page_seo(
    entry,
    locale,
    fallback,
    entry.frontmatter.title,
    entry.frontmatter.description,
    false,
  )
  const pluginData = await loadPluginPageData({
    root: site.root,
    site,
    locale,
    entry,
    document,
  })

  return {
    ...base_payload(slug, entry, fallback),
    document,
    title: entry.frontmatter.title,
    description: entry.frontmatter.description,
    seo,
    isDocs: false as const,
    isLanding: false as const,
    isPage: false as const,
    toc: [] as readonly TocItem[],
    showToc: false,
    aiActions: false,
    imageZoom: true,
    docsMeta: undefined,
    docsOptions: undefined,
    pluginData,
  }
}

async function render_entry(
  slug: string,
  entry: Entry,
  fallback: boolean,
  locale: string,
) {
  const raw = await readFile(entry.absolute, 'utf8')

  if (isLandingEntry(entry)) {
    return load_standalone_page(
      slug,
      entry,
      fallback,
      locale,
      raw,
      'landing',
    )
  }
  if (isPageEntry(entry)) {
    return load_standalone_page(slug, entry, fallback, locale, raw, 'page')
  }
  if (isDocsEntry(site, entry)) {
    return load_docs_page(slug, entry, fallback, locale, raw)
  }
  return load_plain_page(slug, entry, fallback, locale, raw)
}

export async function load({
  params,
}: {
  readonly params: { readonly path: string }
}) {
  const locale = getLocale()
  const slug = params.path
  const found = findEntry(site, locale, slug)

  if (!found) {
    const target = findFolderRedirect(site, locale, slug)

    if (target) redirect(307, target)
    error(404, 'Not found')
  }

  return render_entry(slug, found.entry, found.fallback, locale)
}

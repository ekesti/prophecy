import { readFile } from 'node:fs/promises'

import {
  buildDocsPageMeta,
  buildPageSeo,
  docsCollectionOptions,
  findEntry,
  findFolderRedirect,
  getLocale,
  isDocsEntry,
  isLandingEntry,
  loadPageBenchmarks,
  parseDocMarkdown,
  parseMarkdown,
  pathOf,
} from '@ekesti/prophecy'
import type { Entry, SeoBreadcrumb, TocItem } from '@ekesti/prophecy'
import { error, redirect } from '@sveltejs/kit'
import { site } from 'virtual:prophecy/server'

export const prerender = true

function tocDepthOf(toc: boolean | { readonly depth: number }): number {
  return typeof toc === 'object' ? toc.depth : 3
}

function basePayload(slug: string, entry: Entry, fallback: boolean) {
  const { locales } = site.spec.i18n

  return {
    slug,
    fallback,
    frontmatter: entry.frontmatter,
    languages: locales.map((tag) => ({
      locale: tag,
      href: pathOf(site.spec, tag, slug),
    })),
    alternates: locales
      .filter((tag) => site.entries.get(tag)?.has(slug))
      .map((tag) => ({ locale: tag, href: pathOf(site.spec, tag, slug) })),
    canonical: fallback ? pathOf(site.spec, entry.locale, slug) : undefined,
  }
}

function findCollection(id: string | undefined) {
  return id ? site.collections.find((item) => item.id === id) : undefined
}

function siteHasSlug(): ((slug: string) => boolean) | undefined {
  const baseEntries = site.entries.get(site.spec.i18n.default)

  return baseEntries ? (target) => baseEntries.has(target) : undefined
}

function shouldShowToc(entry: Entry, collectionToc: unknown): boolean {
  return entry.frontmatter.toc !== false && collectionToc !== false
}

function imageOf(entry: Entry): string | undefined {
  const { image, cover } = entry.frontmatter

  if (typeof image === 'string') return image
  return typeof cover === 'string' ? cover : undefined
}

function pageSeo(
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
    image: imageOf(entry),
    breadcrumbs,
    isDocs,
  })
}

async function loadDocsPage(
  slug: string,
  entry: Entry,
  fallback: boolean,
  locale: string,
  raw: string,
) {
  const collection = findCollection(entry.collection)
  const docsOptions = docsCollectionOptions(collection)
  const showToc = shouldShowToc(entry, docsOptions.toc)
  const parsed = await parseDocMarkdown(raw, {
    key: entry.key,
    collection: entry.collection,
    mounted: Boolean(collection?.spec.source),
    file: entry.file,
    locale,
    i18n: site.spec.i18n,
    repo: site.spec.repo,
    hasSlug: siteHasSlug(),
    tocDepth: tocDepthOf(docsOptions.toc),
    stripLeadingH1: true,
  })
  const docsMeta = buildDocsPageMeta(site, entry, locale)
  const benchmarks = await loadPageBenchmarks(site.root, parsed.document)
  const title = entry.frontmatter.title ?? parsed.title
  const metaDescription =
    entry.frontmatter.description ?? parsed.description
  const seo = pageSeo(
    entry,
    locale,
    fallback,
    title,
    metaDescription,
    true,
    docsMeta.breadcrumbs,
  )

  return {
    ...basePayload(slug, entry, fallback),
    document: parsed.document,
    title,
    description: entry.frontmatter.description,
    metaDescription,
    seo,
    isDocs: true as const,
    isLanding: false as const,
    toc: showToc ? parsed.toc : ([] as readonly TocItem[]),
    showToc,
    docsMeta,
    docsOptions,
    benchmarks,
  }
}

async function loadLandingPage(
  slug: string,
  entry: Entry,
  fallback: boolean,
  locale: string,
  raw: string,
) {
  const parsed = await parseDocMarkdown(raw, {
    key: entry.key,
    collection: entry.collection,
    mounted: false,
    file: entry.file,
    locale,
    i18n: site.spec.i18n,
    repo: site.spec.repo,
    hasSlug: siteHasSlug(),
    tocDepth: 2,
    stripLeadingH1: false,
  })
  const title = entry.frontmatter.title ?? parsed.title
  const metaDescription =
    entry.frontmatter.description ?? parsed.description
  const seo = pageSeo(
    entry,
    locale,
    fallback,
    title,
    metaDescription,
    false,
  )
  const benchmarks = await loadPageBenchmarks(site.root, parsed.document)

  return {
    ...basePayload(slug, entry, fallback),
    document: parsed.document,
    title,
    description: entry.frontmatter.description,
    metaDescription,
    seo,
    isDocs: false as const,
    isLanding: true as const,
    toc: [] as readonly TocItem[],
    showToc: false,
    docsMeta: undefined,
    docsOptions: undefined,
    benchmarks,
  }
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

  const { entry, fallback } = found
  const raw = await readFile(entry.absolute, 'utf8')

  if (isLandingEntry(entry)) {
    return loadLandingPage(slug, entry, fallback, locale, raw)
  }

  if (isDocsEntry(site, entry)) {
    return loadDocsPage(slug, entry, fallback, locale, raw)
  }

  const document = await parseMarkdown(raw)
  const seo = pageSeo(
    entry,
    locale,
    fallback,
    entry.frontmatter.title,
    entry.frontmatter.description,
    false,
  )

  return {
    ...basePayload(slug, entry, fallback),
    document,
    title: entry.frontmatter.title,
    description: entry.frontmatter.description,
    metaDescription: entry.frontmatter.description,
    seo,
    isDocs: false as const,
    isLanding: false as const,
    toc: [] as readonly TocItem[],
    showToc: false,
    docsMeta: undefined,
    docsOptions: undefined,
  }
}

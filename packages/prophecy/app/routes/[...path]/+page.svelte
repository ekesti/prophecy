<script lang="ts">
  import { MarkdownDocument } from '@comark/svelte'
  import type { NavSection, PageSeo } from '@ekesti/prophecy'
  import {
    DocsLayout,
    docsComponents,
    LandingLayout,
    setBenchmarkContext,
  } from '@ekesti/prophecy/docs'
  import type {
    BenchmarkDataset,
    DocsLocaleLink,
    DocsPageMeta,
    DocsRepoConfig,
    TocItem,
  } from '@ekesti/prophecy/docs'
  import { strings } from '@ekesti/prophecy/runtime'
  import { SeoHead } from '@ekesti/prophecy/ui'
  import { components as siteComponents } from 'virtual:prophecy/components'

  interface DocData {
    readonly locale: string
    readonly nav: readonly NavSection[]
    readonly repo?: DocsRepoConfig
    readonly slug: string
    readonly title?: string
    readonly description?: string
    readonly metaDescription?: string
    readonly seo: PageSeo
    readonly fallback: boolean
    readonly canonical?: string
    readonly frontmatter: Readonly<Record<string, unknown>>
    readonly languages: readonly DocsLocaleLink[]
    readonly alternates: readonly DocsLocaleLink[]
    readonly document: Parameters<typeof MarkdownDocument>[1]['value']
    readonly isDocs: boolean
    readonly isLanding: boolean
    readonly toc: readonly TocItem[]
    readonly showToc: boolean
    readonly docsMeta?: DocsPageMeta
    readonly benchmarks?: Readonly<Record<string, BenchmarkDataset>>
  }

  const t = strings('doc', {
    languages: 'Languages',
    untranslated: 'This page is not available in your language yet.',
  })

  let { data }: { readonly data: DocData } = $props()

  setBenchmarkContext({
    get datasets() {
      return data.benchmarks ?? {}
    },
  })

  const badge = $derived(
    typeof data.frontmatter.badge === 'string'
      ? data.frontmatter.badge
      : undefined,
  )
  const mergedComponents = $derived({
    ...docsComponents,
    ...siteComponents,
  })
</script>

<SeoHead {...data.seo} icons={undefined} />

{#if data.isLanding}
  <LandingLayout>
    <MarkdownDocument value={data.document} components={mergedComponents} />
  </LandingLayout>
{:else if data.isDocs && data.docsMeta}
  <DocsLayout
    slug={data.slug}
    title={data.title}
    description={data.description}
    cover={typeof data.frontmatter.cover === 'string'
      ? data.frontmatter.cover
      : undefined}
    {badge}
    fallback={data.fallback}
    canonical={data.canonical}
    toc={data.toc}
    showToc={data.showToc}
    meta={data.docsMeta}
    nav={data.nav}
    repo={data.repo}
  >
    <MarkdownDocument value={data.document} components={mergedComponents} />
  </DocsLayout>
{:else}
  <main>
    {#if data.languages.length > 1}
      <nav aria-label={t.languages()}>
        {#each data.languages as { locale, href } (locale)}
          <a
            {href}
            hreflang={locale}
            aria-current={locale === data.locale ? 'page' : undefined}
          >
            {locale}
          </a>
        {/each}
      </nav>
    {/if}

    {#if data.fallback}
      <p>{t.untranslated()}</p>
    {/if}

    <MarkdownDocument value={data.document} />
  </main>
{/if}

<script lang="ts">
  import { MarkdownDocument } from '@comark/svelte'
  import type { PageSeo } from '@ekesti/prophecy'
  import {
    DocsLayout,
    docsComponents,
    LandingLayout,
    PageLayout,
  } from '@ekesti/prophecy/docs'
  import type {
    DocsLocaleLink,
    DocsPageMeta,
    TocItem,
  } from '@ekesti/prophecy/docs'
  import { PROPHECY_PAGE_DATA_KEY, strings } from '@ekesti/prophecy/runtime'
  import { SeoHead } from '@ekesti/prophecy/ui'
  import { setContext } from 'svelte'
  import { components as siteComponents } from 'virtual:prophecy/components'
  import { components as pluginComponents } from 'virtual:prophecy/plugins/client'
  import { slots } from 'virtual:prophecy/slots'

  interface _DocData {
    readonly locale: string
    readonly slug: string
    readonly title?: string
    readonly description?: string
    readonly seo: PageSeo
    readonly lastUpdated?: string
    readonly fallback: boolean
    readonly originalHref?: string
    readonly frontmatter: Readonly<Record<string, unknown>>
    readonly languages: readonly DocsLocaleLink[]
    readonly document: Parameters<typeof MarkdownDocument>[1]['value']
    readonly isDocs: boolean
    readonly isLanding: boolean
    readonly isPage: boolean
    readonly toc: readonly TocItem[]
    readonly showToc: boolean
    readonly aiActions?: boolean
    readonly imageZoom?: boolean
    readonly docsMeta?: DocsPageMeta
    readonly pluginData?: Readonly<Record<string, unknown>>
  }

  const t = strings('doc', {
    languages: 'Languages',
    untranslated: 'This page is not available in your language yet.',
  })

  let { data }: { readonly data: _DocData } = $props()

  setContext(PROPHECY_PAGE_DATA_KEY, () => data.pluginData ?? {})

  const badge = $derived(
    typeof data.frontmatter.badge === 'string'
      ? data.frontmatter.badge
      : undefined,
  )
  const mergedComponents = $derived({
    ...docsComponents,
    ...pluginComponents,
    ...siteComponents,
  })
</script>

<SeoHead {...data.seo} icons={undefined} />

{#if data.isLanding}
  <LandingLayout {slots}>
    <MarkdownDocument value={data.document} components={mergedComponents} />
  </LandingLayout>
{:else if data.isPage}
  <PageLayout imageZoom={data.imageZoom} {slots}>
    <MarkdownDocument value={data.document} components={mergedComponents} />
  </PageLayout>
{:else if data.isDocs && data.docsMeta}
  <DocsLayout
    slug={data.slug}
    locale={data.locale}
    title={data.title}
    description={data.description}
    cover={typeof data.frontmatter.cover === 'string'
      ? data.frontmatter.cover
      : undefined}
    {badge}
    fallback={data.fallback}
    canonical={data.originalHref}
    toc={data.toc}
    showToc={data.showToc}
    markdownPath={data.seo.markdownPath}
    markdownHref={data.seo.markdownHref}
    aiActions={data.aiActions}
    lastUpdated={data.lastUpdated}
    imageZoom={data.imageZoom}
    meta={data.docsMeta}
    {slots}
  >
    <MarkdownDocument value={data.document} components={mergedComponents} />
  </DocsLayout>
{:else}
  <main id="p-main-content" tabindex="-1">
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

    <MarkdownDocument value={data.document} components={mergedComponents} />
  </main>
{/if}

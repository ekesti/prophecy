<script lang="ts">
  import { MarkdownDocument } from '@comark/svelte'
  import type { Icon, SiteLogo } from '@ekesti/prophecy'
  import { DocsLayout, docsComponents } from '@ekesti/prophecy/docs'
  import type {
    DocsCollectionOptions,
    DocsLocaleLink,
    DocsPageMeta,
    DocsRepoConfig,
    DocsThemeConfig,
    TocItem,
  } from '@ekesti/prophecy/docs'
  import { strings } from '@ekesti/prophecy/runtime'
  import { components as siteComponents } from 'virtual:prophecy/components'
  import { loadSearchIndex } from 'virtual:prophecy/search'

  interface DocData {
    readonly locale: string
    readonly homeHref?: string
    readonly siteTitle: string
    readonly siteDescription?: string
    readonly siteLogo?: SiteLogo
    readonly siteSecondaryLogo?: Icon
    readonly theme?: DocsThemeConfig
    readonly repo?: DocsRepoConfig
    readonly slug: string
    readonly title?: string
    readonly description?: string
    readonly metaDescription?: string
    readonly fallback: boolean
    readonly canonical?: string
    readonly frontmatter: Readonly<Record<string, unknown>>
    readonly languages: readonly DocsLocaleLink[]
    readonly alternates: readonly DocsLocaleLink[]
    readonly document: Parameters<typeof MarkdownDocument>[1]['value']
    readonly isDocs: boolean
    readonly toc: readonly TocItem[]
    readonly showToc: boolean
    readonly docsMeta?: DocsPageMeta
    readonly docsOptions?: DocsCollectionOptions
  }

  const t = strings('doc', {
    languages: 'Languages',
    untranslated: 'This page is not available in your language yet.',
  })

  let { data }: { readonly data: DocData } = $props()

  const title = $derived(
    data.title && data.title !== data.siteTitle
      ? `${data.title} · ${data.siteTitle}`
      : data.siteTitle,
  )
  const description = $derived(
    data.metaDescription ?? data.description ?? data.siteDescription,
  )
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

<svelte:head>
  <title>{title}</title>
  {#if description}
    <meta name="description" content={description} />
  {/if}
  {#if data.canonical}
    <link rel="canonical" href={data.canonical} />
  {/if}
  {#if data.alternates.length > 1}
    {#each data.alternates as { locale, href } (locale)}
      <link rel="alternate" hreflang={locale} {href} />
    {/each}
  {/if}
</svelte:head>

{#if data.isDocs && data.docsMeta}
  <DocsLayout
    siteTitle={data.siteTitle}
    siteLogo={data.siteLogo}
    siteSecondaryLogo={data.siteSecondaryLogo}
    homeHref={data.homeHref}
    locale={data.locale}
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
    searchEnabled={data.docsOptions?.search ?? true}
    meta={data.docsMeta}
    languages={data.languages}
    theme={data.theme}
    repo={data.repo}
    {loadSearchIndex}
  >
    <MarkdownDocument value={data.document} components={mergedComponents} />
  </DocsLayout>
{:else}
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
{/if}

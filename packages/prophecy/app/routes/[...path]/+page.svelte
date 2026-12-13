<script lang="ts">
  import { MarkdownDocument } from '@comark/svelte'
  import { strings } from '@ekesti/prophecy/runtime'

  interface Link {
    readonly locale: string
    readonly href: string
  }

  interface DocData {
    readonly locale: string
    readonly siteTitle: string
    readonly siteDescription?: string
    readonly title?: string
    readonly description?: string
    readonly fallback: boolean
    readonly canonical?: string
    readonly languages: readonly Link[]
    readonly alternates: readonly Link[]
    readonly document: Parameters<typeof MarkdownDocument>[1]['value']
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
  const description = $derived(data.description ?? data.siteDescription)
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

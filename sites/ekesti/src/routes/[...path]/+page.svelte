<script lang="ts">
  import { MarkdownDocument } from '@comark/svelte'
  import { strings } from '@ekesti/prophecy/runtime'

  import type { PageProps } from './$types'

  const t = strings('doc', {
    languages: 'Languages',
    untranslated: 'This page is not available in your language yet.',
  })

  let { data }: PageProps = $props()

  const title = $derived(
    data.title && data.title !== data.site_title
      ? `${data.title} · ${data.site_title}`
      : data.site_title,
  )
</script>

<svelte:head>
  <title>{title}</title>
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

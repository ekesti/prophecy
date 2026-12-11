<script lang="ts">
  import { MarkdownDocument } from '@comark/svelte'

  import { m } from '#lib/paraglide/messages.js'
  import { getLocale } from '#lib/paraglide/runtime.js'

  import type { PageProps } from './$types'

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
  <nav aria-label={m.languages()}>
    {#each data.languages as { locale, href } (locale)}
      <a
        {href}
        hreflang={locale}
        aria-current={locale === getLocale() ? 'page' : undefined}
      >
        {locale}
      </a>
    {/each}
  </nav>
{/if}

{#if data.fallback}
  <p>{m.untranslated()}</p>
{/if}

<MarkdownDocument value={data.document} />

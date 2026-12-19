<script lang="ts">
  import type {
    Icon,
    NavSection,
    SeoIcon,
    SiteLogo,
  } from '@ekesti/prophecy'
  import { SiteShell } from '@ekesti/prophecy/docs'
  import type {
    DocsFooterConfig,
    DocsRepoConfig,
    DocsThemeConfig,
    DocsVersionLink,
  } from '@ekesti/prophecy/docs'
  import type { Snippet } from 'svelte'
  import { loadSearchIndex } from 'virtual:prophecy/search'

  interface Props {
    data: {
      readonly locale: string
      readonly homeHref: string
      readonly siteTitle: string
      readonly siteDescription?: string
      readonly siteLogo?: SiteLogo
      readonly siteSecondaryLogo?: Icon
      readonly icons?: readonly SeoIcon[]
      readonly theme?: DocsThemeConfig
      readonly repo?: DocsRepoConfig
      readonly footer?: DocsFooterConfig
      readonly nav: readonly NavSection[]
      readonly versions: readonly DocsVersionLink[]
      readonly isDocsSite: boolean
    }
    children: Snippet
  }

  let { data, children }: Props = $props()

  $effect(() => {
    document.documentElement.lang = data.locale
  })
</script>

<svelte:head>
  {#if data.icons?.length}
    {#each data.icons as icon (`${icon.href}:${icon.media ?? ''}`)}
      <link
        rel="icon"
        href={icon.href}
        media={icon.media}
        type={icon.type}
      />
    {/each}
  {/if}
</svelte:head>

{#key data.locale}
  {#if data.isDocsSite}
    <SiteShell
      locale={data.locale}
      homeHref={data.homeHref}
      siteTitle={data.siteTitle}
      siteDescription={data.siteDescription}
      siteLogo={data.siteLogo}
      siteSecondaryLogo={data.siteSecondaryLogo}
      theme={data.theme}
      repo={data.repo}
      footer={data.footer}
      nav={data.nav}
      versions={data.versions}
      {loadSearchIndex}
    >
      {@render children()}
    </SiteShell>
  {:else}
    {@render children()}
  {/if}
{/key}

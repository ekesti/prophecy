<script lang="ts">
  import 'virtual:prophecy/theme'
  import type {
    HeadTag,
    Icon,
    NavSection,
    SeoIcon,
    SiteLogo,
  } from '@ekesti/prophecy'
  import { SiteShell } from '@ekesti/prophecy/docs'
  import type {
    DocsBannerConfig,
    DocsFooterConfig,
    DocsRepoConfig,
    DocsSocialLink,
    DocsThemeConfig,
    DocsVersionLink,
  } from '@ekesti/prophecy/docs'
  import { serializeHeadScript } from '@ekesti/prophecy/internal/runtime'
  import type { Snippet } from 'svelte'
  import { loadSearchIndex } from 'virtual:prophecy/search'
  import { slots } from 'virtual:prophecy/slots'

  interface _Props {
    data: {
      readonly locale: string
      readonly homeHref: string
      readonly siteTitle: string
      readonly siteDescription?: string
      readonly siteLogo?: SiteLogo
      readonly siteSecondaryLogo?: Icon
      readonly icons?: readonly SeoIcon[]
      readonly head?: readonly HeadTag[]
      readonly banner?: DocsBannerConfig
      readonly social?: readonly DocsSocialLink[]
      readonly theme?: DocsThemeConfig
      readonly repo?: DocsRepoConfig
      readonly footer?: DocsFooterConfig
      readonly nav: readonly NavSection[]
      readonly versions: readonly DocsVersionLink[]
      readonly isDocsSite: boolean
    }
    children: Snippet
  }

  let { data, children }: _Props = $props()

  $effect(() => {
    document.documentElement.lang = data.locale
    if (data.theme?.grain === false) {
      document.documentElement.dataset.grain = 'off'
    } else {
      delete document.documentElement.dataset.grain
    }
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
  {#if data.head?.length}
    {#each data.head as item, index (`${item.tag}-${index}`)}
      {#if item.tag === 'link'}
        <link {...item.attrs} />
      {:else if item.tag === 'meta'}
        <meta {...item.attrs} />
      {:else if item.tag === 'script'}
        <!-- eslint-disable-next-line svelte/no-at-html-tags -->
        {@html serializeHeadScript(item)}
      {/if}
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
      social={data.social}
      banner={data.banner}
      footer={data.footer}
      nav={data.nav}
      versions={data.versions}
      {slots}
      {loadSearchIndex}
    >
      {@render children()}
    </SiteShell>
  {:else}
    {@render children()}
  {/if}
{/key}

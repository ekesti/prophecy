<script lang="ts">
  import { strings } from '@ekesti/prophecy/runtime'
  import {
    GithubIcon,
    SearchTrigger,
    TopbarShell,
  } from '@ekesti/prophecy/ui'
  import type { Snippet } from 'svelte'

  import Logo from '#lib/brand/logo.svelte'

  const t = strings('header', {
    search: 'Search',
    home: 'Ekesti, home',
    github: 'Ekesti on GitHub',
  })

  interface _Props {
    /**
     * Where the brand and search links go.
     */
    home: string
    /**
     * Controls at the slab's end, after search.
     */
    actions?: Snippet
  }

  let { home, actions: extraActions }: _Props = $props()
</script>

<!-- The masthead, collapsed to its black slab: the Lead mark, search and controls. -->
<TopbarShell class="mast slab">
  {#snippet brand()}
    <a class="brand" href={home}>
      <Logo label="" class="mast-logo" />
      <span class="p-sr-only">{t.home()}</span>
    </a>
  {/snippet}
  {#snippet actions()}
    <SearchTrigger
      label={t.search()}
      shortcut="/"
      href={home}
      responsive={false}
      minWidth="168px"
      class="search"
    />
    <a
      class="source p-key p-key-icon"
      href="https://github.com/ekesti"
      aria-label={t.github()}
    >
      <GithubIcon size={18} />
    </a>
    {@render extraActions?.()}
  {/snippet}
</TopbarShell>

<style>
  :global(header.p-topbar.mast) {
    width: var(--sheet);
    margin-inline: auto;
  }

  :global(.band header.p-topbar.mast) {
    --p-bar-bg: transparent;
  }

  .brand {
    display: flex;
    align-items: center;
    gap: 10px;
    text-decoration: none;
  }

  .brand :global(.mast-logo) {
    width: 40px;
  }

  :global(header.p-topbar.mast .p-search-kbd) {
    width: 22px;
    padding-inline: 0;
    font: inherit;
  }

  .source {
    width: 32px;
    padding: 0;
  }

  @media (width < 45rem) {
    :global(header.p-topbar.mast .search) {
      display: none;
    }
  }

  @media (width < 680px), (height < 580px) {
    :global(header.p-topbar.mast) {
      --p-bar-h: var(--band);
      --p-bar-pad-x: 0px;
    }

    .brand {
      min-height: 44px;
    }

    .source {
      width: 40px;
      height: min(40px, var(--band) - 8px);
    }
  }
</style>

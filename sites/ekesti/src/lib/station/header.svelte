<script lang="ts">
  import { strings } from '@ekesti/prophecy/runtime'
  import Search from '@lucide/svelte/icons/search'
  import type { Snippet } from 'svelte'

  import Logo from '#lib/brand/logo.svelte'

  const t = strings('header', {
    search: 'Search',
    home: 'Ekesti, home',
    github: 'Ekesti on GitHub',
  })

  interface Props {
    /**
     * Where the brand and search links go.
     */
    home: string
    /**
     * Controls at the slab's end, after search.
     */
    actions?: Snippet
  }

  let { home, actions }: Props = $props()
</script>

<!-- The masthead, collapsed to its black slab: the Lead mark, search and controls. -->
<header class="mast">
  <div class="slab">
    <a class="brand" href={home}>
      <Logo label="" class="mast-logo" />
      <span class="visually-hidden">{t.home()}</span>
    </a>
    <div class="end">
      <a class="search key field label" href={home}>
        <span class="find">
          <Search size={14} strokeWidth={2} aria-hidden="true" />
          {t.search()}
        </span>
        <kbd>/</kbd>
      </a>
      <a
        class="source key"
        href="https://github.com/ekesti"
        aria-label={t.github()}
      >
        <svg width="18" height="18" viewBox="0 0 16 16" aria-hidden="true">
          <path
            fill="currentColor"
            d="M8 0C3.58 0 0 3.58 0 8c0 3.54 2.29 6.53 5.47 7.59.4.07.55-.17.55-.38 0-.19-.01-.82-.01-1.49-2.01.37-2.53-.49-2.69-.94-.09-.23-.48-.94-.82-1.13-.28-.15-.68-.52-.01-.53.63-.01 1.08.58 1.23.82.72 1.21 1.87.87 2.33.66.07-.52.28-.87.51-1.07-1.78-.2-3.64-.89-3.64-3.95 0-.87.31-1.59.82-2.15-.08-.2-.36-1.02.08-2.12 0 0 .67-.21 2.2.82a7.65 7.65 0 0 1 2-.27c.68 0 1.36.09 2 .27 1.53-1.04 2.2-.82 2.2-.82.44 1.1.16 1.92.08 2.12.51.56.82 1.27.82 2.15 0 3.07-1.87 3.75-3.65 3.95.29.25.54.73.54 1.48 0 1.07-.01 1.93-.01 2.2 0 .21.15.46.55.38A8.013 8.013 0 0 0 16 8c0-4.42-3.58-8-8-8Z"
          />
        </svg>
      </a>
      {@render actions?.()}
    </div>
  </div>
</header>

<style>
  .mast {
    width: var(--sheet);
    margin-inline: auto;
  }

  .slab {
    display: flex;
    align-items: center;
    gap: 28px;
    height: 56px;
    padding-inline: 12px;
    border-radius: 0 0 var(--radius-small) var(--radius-small);
    background: var(--slab, var(--ink));
    color: var(--paper);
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

  .end {
    display: flex;
    align-items: center;
    gap: 8px;
    margin-left: auto;
  }

  /* The search field: wider than its label, as a field is. */
  .search {
    min-width: 168px;
  }

  .find {
    display: flex;
    align-items: center;
    gap: 8px;
  }

  .source {
    width: 32px;
    padding: 0;
  }

  @media (width < 45rem) {
    .search {
      display: none;
    }
  }

  @media (width < 680px), (height < 580px) {
    .brand {
      min-height: 44px;
    }

    .source {
      width: 40px;
      height: min(40px, var(--band) - 8px);
    }
  }
</style>

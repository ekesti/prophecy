<script lang="ts">
  import Search from '@lucide/svelte/icons/search'
  import type { Snippet } from 'svelte'

  import Logo from '#lib/brand/logo.svelte'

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
      <span class="visually-hidden">Ekesti, home</span>
    </a>
    <div class="end">
      <a class="search key field label" href={home}>
        <span class="find">
          <Search size={14} strokeWidth={2} aria-hidden="true" />
          Search
        </span>
        <kbd>/</kbd>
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

  @media (width < 45rem) {
    .search {
      display: none;
    }
  }
</style>

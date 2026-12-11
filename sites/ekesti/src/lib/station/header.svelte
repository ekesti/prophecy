<script lang="ts">
  import ArrowUpRight from '@lucide/svelte/icons/arrow-up-right'
  import Search from '@lucide/svelte/icons/search'
  import type { Snippet } from 'svelte'

  import Logo from '#lib/brand/logo.svelte'

  interface Props {
    /**
     * Where the brand, search and source links go.
     */
    home: string
    /**
     * Controls at the slab's end, after the source link.
     */
    actions?: Snippet
  }

  let { home, actions }: Props = $props()
</script>

<!-- The masthead, collapsed to its black slab: the brand, search and source, and any controls. -->
<header class="mast">
  <div class="slab">
    <a class="brand" href={home}>
      <Logo label="" class="mast-logo" />
      <span class="word">Ekesti</span>
      <span class="visually-hidden">, home</span>
    </a>
    <div class="end">
      <a class="search key field label" href={home}>
        <span class="find">
          <Search size={14} strokeWidth={2} aria-hidden="true" />
          Search
        </span>
        <kbd>/</kbd>
      </a>
      <a class="source key label" href={home}>
        GitHub
        <ArrowUpRight size={14} strokeWidth={2} aria-hidden="true" />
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
    padding-inline: 18px 16px;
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

  .word {
    font-size: 1.375rem;
    font-stretch: 62%;
    font-weight: 900;
    letter-spacing: 0.03em;
    text-transform: uppercase;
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

  .source {
    gap: 6px;
  }

  .find {
    display: flex;
    align-items: center;
    gap: 8px;
  }

  @media (width < 45rem) {
    .search,
    .source {
      display: none;
    }
  }
</style>

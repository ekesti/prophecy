<script lang="ts">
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
      <a class="search" href={home}>
        <span class="label">Search</span>
        <kbd class="label">/</kbd>
      </a>
      <a class="label source" href={home}>GitHub ↗</a>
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
    gap: 20px;
    margin-left: auto;
  }

  .search {
    display: flex;
    align-items: center;
    gap: 40px;
    height: 32px;
    padding: 0 4px 0 12px;
    border: 1.5px solid var(--on-ink-2);
    border-radius: 6px;
    color: var(--on-ink-2);
    text-decoration: none;
  }

  .search:hover {
    border-color: var(--paper);
    color: var(--paper);
  }

  kbd {
    display: grid;
    place-items: center;
    width: 22px;
    height: 22px;
    border-radius: 4px;
    background: color-mix(in oklab, var(--paper) 14%, transparent);
  }

  .source {
    text-decoration: none;
  }

  .source:hover {
    color: var(--vermilion-on-ink);
  }

  @media (width < 45rem) {
    .search,
    .source {
      display: none;
    }
  }
</style>

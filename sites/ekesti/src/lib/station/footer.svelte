<script lang="ts">
  import type { Snippet } from 'svelte'

  import Glyphs from './glyphs.svelte'

  interface Props {
    /**
     * Content at the slab's end, opposite the copyright line.
     */
    end?: Snippet
  }

  let { end }: Props = $props()
</script>

<!--
  The colophon, collapsed to its base row: the second black slab, mirroring
  the masthead.
-->
<footer class="foot">
  <div class="slab">
    <div class="base">
      <span class="label owner">© 2026 Ekesti Labs</span>
      <Glyphs text="end of transmission ekesti" class="foot-glyphs" />
      {#if end}
        <div class="end">{@render end()}</div>
      {/if}
    </div>
  </div>
</footer>

<style>
  .foot {
    width: var(--sheet);
    margin: 0 auto;
  }

  /* Collapsed: the slab keeps its side padding and loses the tall top. */
  .slab {
    display: grid;
    grid-template-columns: repeat(12, minmax(0, 1fr));
    column-gap: var(--gap);
    padding: 0 12px;
    border-radius: var(--radius-small) var(--radius-small) 0 0;
    background: var(--slab, var(--ink));
    color: var(--paper);
  }

  /* Alone, the base row needs no rule above it. */
  .base {
    grid-column: 1 / -1;
    display: grid;
    grid-template-columns: auto 1fr auto;
    gap: 24px;
    align-items: center;
    color: var(--on-ink-2);
  }

  .owner {
    font-weight: 700;
  }

  .base :global(.foot-glyphs) {
    justify-self: end;
    height: 6px;
    opacity: 0.5;
    transition: opacity 240ms var(--settle, ease);
  }

  .base:has(.end :global(> :hover)) :global(.foot-glyphs) {
    opacity: 0;
    transition-delay: 350ms;
  }

  .base:has(.end :global(> :focus-visible)) :global(.foot-glyphs) {
    opacity: 0;
    transition-delay: 0s;
  }

  .end {
    display: flex;
    align-items: center;
    justify-self: end;
    color: var(--paper);
  }

  @media (width < 45rem) {
    .base {
      grid-template-columns: 1fr auto;
    }

    .base :global(.foot-glyphs) {
      display: none;
    }
  }
</style>

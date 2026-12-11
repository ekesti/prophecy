<script lang="ts">
  import Barcode from './barcode.svelte'
  import Glyphs from './glyphs.svelte'
</script>

<!--
  The colophon, collapsed to its base row: the second black slab, mirroring
  the masthead.
-->
<footer class="foot">
  <div class="slab">
    <div class="base">
      <span class="label">© 2026 Ekesti</span>
      <Glyphs text="end of transmission ekesti" class="foot-glyphs" />
      <span class="code"><Barcode value="ekesti" /></span>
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
    padding: 0 28px;
    border-radius: var(--radius-small) var(--radius-small) 0 0;
    background: var(--slab, var(--ink));
    color: var(--paper);
  }

  /* Alone, the base row needs no rule above it. */
  .base {
    grid-column: 1 / -1;
    display: grid;
    grid-template-columns: auto 1fr 140px;
    gap: 24px;
    align-items: center;
    color: var(--on-ink-2);
  }

  .base :global(.foot-glyphs) {
    justify-self: end;
    height: 6px;
    opacity: 0.5;
  }

  .code {
    height: 18px;
    color: var(--paper);
  }

  @media (width < 45rem) {
    .slab {
      padding-inline: 18px;
    }

    .base {
      grid-template-columns: 1fr 96px;
    }

    .base :global(.foot-glyphs) {
      display: none;
    }
  }
</style>

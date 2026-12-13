<script lang="ts">
  import { strings } from '@ekesti/prophecy/runtime'

  import Glyphs from './glyphs.svelte'

  const t = strings('footer', {
    copyright: '© 2026 Ekesti Labs',
  })
</script>

<!--
  The colophon, collapsed to its base row: the second black slab, mirroring
  the masthead.
-->
<footer class="foot">
  <div class="slab">
    <span class="label owner">{t.copyright()}</span>
    <Glyphs text="end of transmission ekesti" class="foot-glyphs" />
  </div>
</footer>

<style>
  .foot {
    width: var(--sheet);
    margin: 0 auto;
  }

  .slab {
    display: grid;
    grid-template-columns: auto 1fr;
    gap: 24px;
    align-items: center;
    height: 56px;
    padding: 0 12px;
    border-radius: var(--radius-small) var(--radius-small) 0 0;
    background: var(--slab, var(--ink));
    color: var(--on-ink-2);
  }

  .owner {
    font-weight: 700;
  }

  .slab :global(.foot-glyphs) {
    justify-self: end;
    height: 6px;
    opacity: 0.5;
  }

  @media (width < 45rem) {
    .slab {
      grid-template-columns: 1fr;
    }

    .slab :global(.foot-glyphs) {
      display: none;
    }
  }
</style>

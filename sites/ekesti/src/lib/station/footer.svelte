<script lang="ts">
  import { strings } from '@ekesti/prophecy/runtime'
  import { FooterShell } from '@ekesti/prophecy/ui'

  import Glyphs from './glyphs.svelte'

  const t = strings('footer', {
    copyright: '© 2026 Ekesti Labs',
  })
</script>

<!--
  The colophon, collapsed to its base row: the second black slab, mirroring
  the masthead.
-->
<FooterShell class="foot slab">
  {#snippet start()}
    <span class="p-label owner">{t.copyright()}</span>
  {/snippet}
  {#snippet end()}
    <Glyphs text="end of transmission ekesti" class="foot-glyphs" />
  {/snippet}
</FooterShell>

<style>
  :global(footer.p-footer.foot) {
    width: var(--sheet);
    margin: 0 auto;
    color: var(--on-ink-2);
    --p-footer-fg: inherit;
  }

  :global(.band footer.p-footer.foot) {
    --p-footer-bg: transparent;
  }

  .owner {
    font-weight: 700;
  }

  :global(footer.p-footer.foot .foot-glyphs) {
    display: block;
    height: 6px;
    opacity: 0.5;
  }

  @media (width < 680px), (height < 580px) {
    :global(footer.p-footer.foot) {
      --p-footer-h: var(--band);
      --p-footer-pad-x: 0px;
    }
  }

  @media (width < 45rem) {
    :global(footer.p-footer.foot .p-footer-slab) {
      grid-template-columns: 1fr;
    }

    :global(footer.p-footer.foot .p-footer-end),
    :global(footer.p-footer.foot .foot-glyphs) {
      display: none;
    }
  }
</style>

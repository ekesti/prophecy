<script lang="ts">
  import Glyphs from './glyphs.svelte'
</script>

<!--
  The colophon, collapsed to its base row: the second black slab, mirroring
  the masthead.
-->
<footer class="foot">
  <div class="slab">
    <a
      class="source key"
      href="https://github.com/ekesti"
      aria-label="Ekesti on GitHub"
    >
      <svg width="18" height="18" viewBox="0 0 16 16" aria-hidden="true">
        <path
          fill="currentColor"
          d="M8 0C3.58 0 0 3.58 0 8c0 3.54 2.29 6.53 5.47 7.59.4.07.55-.17.55-.38 0-.19-.01-.82-.01-1.49-2.01.37-2.53-.49-2.69-.94-.09-.23-.48-.94-.82-1.13-.28-.15-.68-.52-.01-.53.63-.01 1.08.58 1.23.82.72 1.21 1.87.87 2.33.66.07-.52.28-.87.51-1.07-1.78-.2-3.64-.89-3.64-3.95 0-.87.31-1.59.82-2.15-.08-.2-.36-1.02.08-2.12 0 0 .67-.21 2.2.82a7.65 7.65 0 0 1 2-.27c.68 0 1.36.09 2 .27 1.53-1.04 2.2-.82 2.2-.82.44 1.1.16 1.92.08 2.12.51.56.82 1.27.82 2.15 0 3.07-1.87 3.75-3.65 3.95.29.25.54.73.54 1.48 0 1.07-.01 1.93-.01 2.2 0 .21.15.46.55.38A8.013 8.013 0 0 0 16 8c0-4.42-3.58-8-8-8Z"
        />
      </svg>
    </a>
    <Glyphs text="end of transmission ekesti" class="foot-glyphs" />
    <span class="label owner">© 2026 Ekesti Labs</span>
  </div>
</footer>

<style>
  .foot {
    width: var(--sheet);
    margin: 0 auto;
  }

  .slab {
    display: grid;
    grid-template-columns: 40px 1fr auto;
    gap: 24px;
    align-items: center;
    height: 56px;
    padding: 0 12px;
    border-radius: var(--radius-small) var(--radius-small) 0 0;
    background: var(--slab, var(--ink));
    color: var(--on-ink-2);
  }

  .source {
    justify-self: center;
    width: 32px;
    padding: 0;
  }

  .owner {
    justify-self: end;
    font-weight: 700;
  }

  .slab :global(.foot-glyphs) {
    justify-self: end;
    height: 6px;
    opacity: 0.5;
  }

  @media (width < 45rem) {
    .slab {
      grid-template-columns: 40px 1fr;
    }

    .slab :global(.foot-glyphs) {
      display: none;
    }
  }
</style>

<script lang="ts">
  import { Shot, type ShotProps } from '@lineform/svelte'

  let props: ShotProps = $props()
</script>

<Shot {...props} />

<style>
  :global(:where(.lf-shot)) {
    --lf-ink: var(--p-fg);
    --lf-paper: var(--p-bg);
    --lf-surface: var(--p-surface);
    --lf-accent: var(--p-accent);
    --lf-border: var(--p-border-strong);
    --lf-muted: var(--p-fg-muted);
    --lf-subtle: var(--p-fg-subtle);
    --lf-overlay: var(--p-ink);
    --lf-overlay-fg: var(--p-paper);
    --lf-tag-bg: var(--p-ink);
    --lf-tag-fg: var(--p-paper);
    --lf-font: var(--p-font-sans);
    --lf-mono: var(--p-font-mono);
    --lf-text-sm: var(--p-text-sm);
  }

  /* Unlayered override: @lineform/svelte sets unlayered margin: 0 on .lf-shot,
     which otherwise beats @layer prophecy.prose's .p-prose figure spacing. */
  :global(.p-prose figure.lf-shot) {
    margin-block: 1.75rem;
  }

  :global(
    .p-prose
      :is(.comark-content, .p-tab-panel, .p-callout-body)
      > figure.lf-shot:first-child
  ),
  :global(.p-prose > figure.lf-shot:first-child) {
    margin-top: 0;
  }

  :global(
    .p-prose
      :is(.comark-content, .p-tab-panel, .p-callout-body)
      > figure.lf-shot:last-child
  ),
  :global(.p-prose > figure.lf-shot:last-child) {
    margin-bottom: 0;
  }
</style>

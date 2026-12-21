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
</style>

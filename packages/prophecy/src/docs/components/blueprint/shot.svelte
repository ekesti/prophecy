<script lang="ts">
  import { Shot, type ShotProps } from '#blueprint'

  let props: ShotProps = $props()
</script>

<Shot {...props} />

<style>
  :global(:where(.bp-shot)) {
    --bp-ink: var(--p-fg);
    --bp-paper: var(--p-bg);
    --bp-surface: var(--p-surface);
    --bp-accent: var(--p-accent);
    --bp-border: var(--p-border-strong);
    --bp-muted: var(--p-fg-muted);
    --bp-subtle: var(--p-fg-subtle);
    --bp-overlay: var(--p-ink);
    --bp-overlay-fg: var(--p-paper);
    --bp-tag-bg: var(--p-ink);
    --bp-tag-fg: var(--p-paper);
    --bp-font: var(--p-font-sans);
    --bp-mono: var(--p-font-mono);
    --bp-text-sm: var(--p-text-sm);
  }
</style>

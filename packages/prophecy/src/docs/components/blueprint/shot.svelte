<script lang="ts">
  import { Shot, type ShotProps } from '#blueprint'

  let props: ShotProps = $props()
</script>

<Shot {...props} />

<style>
  :global(:where(.p-shot)) {
    --bp-ink: var(--p-fg);
    --bp-paper: var(--p-bg);
    --bp-surface: var(--p-surface);
    --bp-accent: var(--p-accent);
    --bp-border: var(--p-border-strong);
    --bp-muted: var(--p-fg-muted);
    --bp-subtle: var(--p-fg-subtle);
    --bp-tag-bg: var(--p-ink);
    --bp-tag-fg: var(--p-paper);
    --bp-text-sm: var(--p-text-sm);
  }
</style>

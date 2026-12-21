<script lang="ts">
  import { Blueprint, type BlueprintProps } from '#blueprint'
  import { docsStrings } from '#src/docs/strings.ts'

  let { labels, ...rest }: BlueprintProps = $props()

  const resolvedLabels = $derived({
    dialog: docsStrings.page.viewDiagram(),
    copied: docsStrings.page.copied(),
    ...labels,
  })
</script>

<Blueprint {...rest} labels={resolvedLabels} />

<style>
  :global(:where(.bp-figure, .bp-fs-root)) {
    --bp-ink: var(--p-fg);
    --bp-paper: var(--p-bg);
    --bp-accent: var(--p-accent);
    --bp-border: var(--p-border-strong);
    --bp-muted: var(--p-fg-muted);
    --bp-danger: var(--p-tone-danger);
    --bp-overlay: var(--p-ink);
    --bp-overlay-fg: var(--p-paper);
    --bp-font: var(--p-font-sans);
    --bp-mono: var(--p-font-mono);
    --bp-dur: var(--p-dur);
    --bp-ease: var(--p-ease);
    --bp-radius: var(--p-radius-sm);
  }

  :global(:where(.bp-svg[data-bp-theme]:not([data-bp-theme='cosmofi']))) {
    --bp-accent: initial;
  }
</style>

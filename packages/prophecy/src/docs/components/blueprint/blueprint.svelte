<script lang="ts">
  import { Blueprint, type BlueprintProps } from '#blueprint'
  import { docsStrings } from '#src/docs/strings.ts'

  let { labels, ...rest }: BlueprintProps = $props()

  const resolvedLabels = $derived({
    dialog: docsStrings.page.viewDiagram(),
    ...labels,
  })
</script>

<Blueprint {...rest} labels={resolvedLabels} />

<style>
  :global(:where(.p-blueprint, .p-blueprint-fs-root)) {
    --bp-ink: var(--p-fg);
    --bp-paper: var(--p-bg);
    --bp-accent: var(--p-accent);
    --bp-border: var(--p-border-strong);
    --bp-muted: var(--p-fg-muted);
    --bp-overlay: var(--p-ink);
    --bp-overlay-fg: var(--p-paper);
    --bp-font: var(--p-font-sans);
    --bp-dur: var(--p-dur);
    --bp-ease: var(--p-ease);
  }
</style>

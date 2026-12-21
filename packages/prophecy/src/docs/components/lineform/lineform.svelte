<script lang="ts">
  import { Lineform, type LineformProps } from '@lineform/svelte'
  import type { Snippet } from 'svelte'

  import { docsStrings } from '../../strings'

  export interface Props extends LineformProps {
    readonly children?: Snippet
  }

  let { labels, children: _children, ...rest }: Props = $props()

  const resolvedLabels = $derived({
    dialog: docsStrings.page.viewDiagram(),
    copied: docsStrings.page.copied(),
    ...labels,
  })
</script>

<Lineform {...rest} labels={resolvedLabels} />

<style>
  :global(:where(.lf-figure, .lf-fs-root)) {
    --lf-ink: var(--p-fg);
    --lf-paper: var(--p-bg);
    --lf-surface: var(--p-surface);
    --lf-scrim: var(--p-scrim);
    --lf-shadow: var(--p-elevation);
    --lf-accent: var(--p-accent);
    --lf-border: var(--p-border-strong);
    --lf-muted: var(--p-fg-muted);
    --lf-danger: var(--p-tone-danger);
    --lf-overlay: var(--p-ink);
    --lf-overlay-fg: var(--p-paper);
    --lf-font: var(--p-font-sans);
    --lf-mono: var(--p-font-mono);
    --lf-dur: var(--p-dur);
    --lf-ease: var(--p-ease);
    --lf-radius: var(--p-radius-md);
  }

  :global(:where(.lf-svg[data-lf-theme]:not([data-lf-theme='cosmofi']))) {
    --lf-accent: initial;
  }
</style>

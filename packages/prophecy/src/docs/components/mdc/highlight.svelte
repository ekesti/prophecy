<!--
  @component
  Inline text highlight (`:hl[text]{color="orange"}` or
  `:highlight[text]{variant="text"}`). Maps named palette colors to
  Prophecy's dual-theme tokens.
-->
<script lang="ts">
  import type { Snippet } from 'svelte'

  export type HighlightColor =
    | 'orange'
    | 'accent'
    | 'blue'
    | 'note'
    | 'green'
    | 'tip'
    | 'purple'
    | 'important'
    | 'amber'
    | 'warning'
    | 'red'
    | 'caution'
    | 'danger'

  export type HighlightVariant = 'soft' | 'text' | 'mark'

  export interface Props {
    readonly color?: HighlightColor | string
    readonly variant?: HighlightVariant | string
    readonly class?: string
    readonly children?: Snippet
  }

  let {
    color = 'orange',
    variant = 'soft',
    class: className = '',
    children,
  }: Props = $props()

  const normalizedColor = $derived(color.trim().toLowerCase() || 'orange')
  const normalizedVariant = $derived(variant.trim().toLowerCase() || 'soft')
</script>

<mark
  class="p-hl {className}"
  data-color={normalizedColor}
  data-variant={normalizedVariant}
>
  {@render children?.()}
</mark>

<style>
  .p-hl {
    --p-hl-tone: var(--p-accent);
    padding: 0.04em 0.32em;
    border-radius: 4px;
    background: color-mix(in oklab, var(--p-hl-tone) 13%, transparent);
    color: var(--p-hl-tone);
    font-weight: 600;
    font-variant-numeric: tabular-nums;
    -webkit-box-decoration-break: clone;
    box-decoration-break: clone;
  }

  .p-hl[data-variant='text'] {
    padding: 0;
    background: none;
  }

  .p-hl[data-variant='mark'] {
    color: var(--p-fg);
    background: color-mix(in oklab, var(--p-hl-tone) 18%, transparent);
  }

  .p-hl[data-color='blue'],
  .p-hl[data-color='note'] {
    --p-hl-tone: var(--p-tone-note);
  }

  .p-hl[data-color='green'],
  .p-hl[data-color='tip'] {
    --p-hl-tone: var(--p-tone-tip);
  }

  .p-hl[data-color='purple'],
  .p-hl[data-color='important'] {
    --p-hl-tone: var(--p-tone-important);
  }

  .p-hl[data-color='amber'],
  .p-hl[data-color='warning'] {
    --p-hl-tone: var(--p-tone-warning);
  }

  .p-hl[data-color='red'],
  .p-hl[data-color='caution'],
  .p-hl[data-color='danger'] {
    --p-hl-tone: var(--p-tone-caution);
  }
</style>

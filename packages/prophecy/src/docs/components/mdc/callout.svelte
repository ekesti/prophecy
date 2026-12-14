<!--
  @component
  Archival callout / admonition block with a heavy 3px left accent rule,
  crisp hairline frame, and subtle 6px corner register ticks.
-->
<script lang="ts">
  import type { Snippet } from 'svelte'

  import { calloutLabel, parseCalloutType } from '../context.ts'
  import Icon from '../icon.svelte'

  interface Props {
    readonly type?: string
    readonly title?: string
    readonly class?: string
    readonly children?: Snippet
  }

  let {
    type = 'note',
    title,
    class: className = '',
    children,
  }: Props = $props()

  const kind = $derived(parseCalloutType(type) ?? 'note')
  const heading = $derived(title ?? calloutLabel(kind))
</script>

<aside class="p-callout {className}" data-type={kind} aria-label={heading}>
  <header class="p-callout-head">
    <Icon name={kind} size={15} class="p-callout-icon" />
    <span class="p-callout-title">{heading}</span>
  </header>
  <div class="p-callout-body">
    {@render children?.()}
  </div>
</aside>

<style>
  .p-callout {
    --p-callout-tone: var(--p-tone-note);
    position: relative;
    margin: 1.5rem 0;
    padding: 0.875rem 1.125rem;
    border-left: 3px solid var(--p-callout-tone);
    border-radius: 0 var(--p-radius-sm) var(--p-radius-sm) 0;
    background: color-mix(
      in oklab,
      var(--p-callout-tone) 6%,
      var(--p-surface)
    );
    box-shadow: inset 0 0 0 1px var(--p-border);
  }

  /* Subtle 6px editorial corner register ticks on the open right corners */
  .p-callout::before,
  .p-callout::after {
    content: '';
    position: absolute;
    right: -1px;
    width: 6px;
    height: 6px;
    pointer-events: none;
    border-right: 1px solid
      color-mix(in oklab, var(--p-callout-tone) 55%, transparent);
  }

  .p-callout::before {
    top: -1px;
    border-top: 1px solid
      color-mix(in oklab, var(--p-callout-tone) 55%, transparent);
  }

  .p-callout::after {
    bottom: -1px;
    border-bottom: 1px solid
      color-mix(in oklab, var(--p-callout-tone) 55%, transparent);
  }

  .p-callout[data-type='note'],
  .p-callout[data-type='info'] {
    --p-callout-tone: var(--p-tone-note);
  }

  .p-callout[data-type='tip'] {
    --p-callout-tone: var(--p-tone-tip);
  }

  .p-callout[data-type='important'] {
    --p-callout-tone: var(--p-tone-important);
  }

  .p-callout[data-type='warning'] {
    --p-callout-tone: var(--p-tone-warning);
  }

  .p-callout[data-type='caution'],
  .p-callout[data-type='danger'] {
    --p-callout-tone: var(--p-tone-danger);
  }

  .p-callout-head {
    display: flex;
    align-items: center;
    gap: 0.45rem;
    margin-bottom: 0.45rem;
    color: var(--p-callout-tone);
  }

  .p-callout-title {
    font-family: var(--p-font-sans);
    font-size: var(--p-text-xs);
    font-weight: 700;
    line-height: 1.3;
    letter-spacing: var(--p-tracking-kicker);
    text-transform: uppercase;
  }

  .p-callout-body {
    font-size: 0.9375rem;
    line-height: 1.65;
    color: var(--p-fg);
  }

  .p-callout-body :global(> :first-child) {
    margin-top: 0;
  }

  .p-callout-body :global(> :last-child) {
    margin-bottom: 0;
  }

  .p-callout-body :global(p) {
    margin-bottom: 0.625rem;
  }
</style>

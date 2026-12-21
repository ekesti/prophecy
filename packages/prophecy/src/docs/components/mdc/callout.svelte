<script lang="ts">
  import type { Snippet } from 'svelte'

  import { calloutLabel, parseCalloutType } from '../context'
  import Icon from '../icon.svelte'

  export interface Props {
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
    <Icon name={kind} size={18} class="p-callout-icon" />
    <span class="p-callout-title">{heading}</span>
  </header>
  <div class="p-callout-body">
    {@render children?.()}
  </div>
</aside>

<style>
  .p-callout {
    --p-callout-tone: var(--p-tone-note);
    margin: 1.5rem 0;
    padding: 1rem 1.125rem;
    border: 1px solid
      color-mix(in oklab, var(--p-callout-tone) 13%, transparent);
    border-radius: var(--p-radius-md);
    background: color-mix(
      in oklab,
      var(--p-callout-tone) 5%,
      var(--p-surface)
    );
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
    gap: 0.55rem;
    margin-bottom: 0.5rem;
    color: var(--p-callout-tone);
  }

  .p-callout-title {
    font-family: var(--p-font-sans);
    font-size: 0.9375rem;
    font-weight: 600;
    line-height: 1.3;
    letter-spacing: -0.01em;
  }

  .p-callout-body {
    font-size: 0.9375rem;
    line-height: 1.65;
    color: var(--p-body);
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

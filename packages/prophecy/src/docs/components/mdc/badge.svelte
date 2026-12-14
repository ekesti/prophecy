<!--
  @component
  Inline archival status or metadata pill with tabular numerals.
-->
<script lang="ts">
  import type { Snippet } from 'svelte'

  export type BadgeVariant =
    | 'default'
    | 'accent'
    | 'note'
    | 'info'
    | 'tip'
    | 'important'
    | 'warning'
    | 'caution'
    | 'danger'

  interface Props {
    readonly variant?: BadgeVariant | string
    readonly label?: string
    readonly class?: string
    readonly children?: Snippet
  }

  let {
    variant = 'default',
    label,
    class: className = '',
    children,
  }: Props = $props()

  const normalized = $derived(variant.trim().toLowerCase() || 'default')
</script>

<span class="p-badge {className}" data-variant={normalized}>
  {#if label}
    {label}
  {:else}
    {@render children?.()}
  {/if}
</span>

<style>
  .p-badge {
    --p-badge-tone: var(--p-fg-muted);
    display: inline-flex;
    align-items: center;
    gap: 0.25rem;
    padding: 0.1rem 0.45rem;
    border: 1px solid
      color-mix(in oklab, var(--p-badge-tone) 32%, transparent);
    border-radius: var(--p-radius-xs);
    background: color-mix(
      in oklab,
      var(--p-badge-tone) 10%,
      var(--p-surface)
    );
    color: var(--p-badge-tone);
    font-family: var(--p-font-sans);
    font-size: 0.6875rem;
    font-weight: 650;
    line-height: 1.4;
    letter-spacing: var(--p-tracking-kicker);
    text-transform: uppercase;
    font-variant-numeric: tabular-nums;
    vertical-align: middle;
    white-space: nowrap;
  }

  .p-badge[data-variant='accent'] {
    --p-badge-tone: var(--p-accent);
  }

  .p-badge[data-variant='note'],
  .p-badge[data-variant='info'] {
    --p-badge-tone: var(--p-tone-note);
  }

  .p-badge[data-variant='tip'] {
    --p-badge-tone: var(--p-tone-tip);
  }

  .p-badge[data-variant='important'] {
    --p-badge-tone: var(--p-tone-important);
  }

  .p-badge[data-variant='warning'] {
    --p-badge-tone: var(--p-tone-warning);
  }

  .p-badge[data-variant='caution'],
  .p-badge[data-variant='danger'] {
    --p-badge-tone: var(--p-tone-danger);
  }
</style>

<!--
  @component
  Generic tactile search entry trigger built on `.p-key` and `.p-key-field`.
  Renders as `<button>` by default or `<a>` when `href` is provided, and
  collapses to icon-only on narrow viewports or when `compact` is set.
-->
<script lang="ts">
  import Search from '@lucide/svelte/icons/search'

  import KbdChip from './kbd-chip.svelte'

  export interface Props {
    readonly label?: string
    readonly shortcut?: string
    readonly ariaLabel?: string
    readonly href?: string
    readonly onclick?: (event: MouseEvent) => void
    readonly compact?: boolean
    readonly responsive?: boolean
    readonly minWidth?: string
    readonly expanded?: boolean
    readonly controls?: string
    readonly iconSize?: number
    readonly class?: string
  }

  let {
    label = 'Search',
    shortcut = '/',
    ariaLabel,
    href,
    onclick,
    compact = false,
    responsive = true,
    minWidth = '168px',
    expanded,
    controls,
    iconSize = 14,
    class: className = '',
  }: Props = $props()

  const resolvedAriaLabel = $derived(ariaLabel ?? label)
  const triggerClass = $derived(
    [
      'p-search-trigger',
      'p-key',
      compact ? 'p-key-icon is-compact' : 'p-key-field p-label',
      responsive && !compact ? 'is-responsive' : '',
      className,
    ]
      .filter(Boolean)
      .join(' '),
  )
</script>

{#snippet inner()}
  <span class="p-search-find">
    <Search size={iconSize} strokeWidth={2} aria-hidden="true" />
    {#if !compact}
      <span class="p-search-label">{label}</span>
    {/if}
  </span>
  {#if !compact && shortcut}
    <KbdChip value={shortcut} class="p-search-kbd" />
  {/if}
{/snippet}

{#if href !== undefined}
  <a
    {href}
    class={triggerClass}
    style:--p-search-min-w={minWidth}
    aria-label={resolvedAriaLabel}
    aria-expanded={expanded}
    aria-controls={controls}
    {onclick}
  >
    {@render inner()}
  </a>
{:else}
  <button
    type="button"
    class={triggerClass}
    style:--p-search-min-w={minWidth}
    aria-label={resolvedAriaLabel}
    aria-expanded={expanded}
    aria-controls={controls}
    {onclick}
  >
    {@render inner()}
  </button>
{/if}

<style>
  .p-search-trigger {
    flex: none;
    color: var(--p-key-fg);
    white-space: nowrap;
  }

  .p-search-trigger:hover,
  .p-search-trigger[aria-expanded='true'] {
    color: var(--p-key-active-fg);
  }

  .p-search-trigger.p-key-field {
    min-width: var(--p-search-min-w, 168px);
  }

  .p-search-find {
    display: inline-flex;
    align-items: center;
    flex: none;
    gap: 8px;
    color: inherit;
    line-height: 1.3;
    white-space: nowrap;
  }

  .p-search-find :global(svg) {
    display: block;
    flex: none;
  }

  .p-search-label {
    color: inherit;
    line-height: 1.3;
    white-space: nowrap;
  }

  .p-search-trigger :global(.p-search-kbd) {
    flex: none;
    white-space: nowrap;
  }

  @media (width < 45rem) {
    .p-search-trigger.is-responsive {
      min-width: 0;
      width: var(--p-key-h);
      height: var(--p-key-h);
      justify-content: center;
      gap: 0;
      padding: 0;
    }

    .p-search-trigger.is-responsive .p-search-label,
    .p-search-trigger.is-responsive :global(.p-search-kbd) {
      display: none;
    }
  }
</style>

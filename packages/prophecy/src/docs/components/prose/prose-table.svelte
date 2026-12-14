<!--
  @component
  Comark `table` override: responsive horizontal scroll wrapper with crisp
  archival hairlines and clean multi-line (`<br>`) cell alignment.
-->
<script lang="ts">
  import type { Snippet } from 'svelte'

  interface Props {
    readonly class?: string
    readonly children?: Snippet
    readonly [key: string]: unknown
  }

  let { class: className = '', children, ...rest }: Props = $props()
</script>

<div class="p-table-wrap">
  <table class="p-table {className}" {...rest}>
    {@render children?.()}
  </table>
</div>

<style>
  .p-table-wrap {
    margin: 1.5rem 0;
    overflow-x: auto;
    border: 1px solid var(--p-border);
    border-radius: var(--p-radius-sm);
    background: var(--p-bg);
  }

  .p-table {
    width: 100%;
    margin: 0;
    border-collapse: collapse;
    font-size: var(--p-text-sm);
    line-height: 1.55;
    font-variant-numeric: tabular-nums;
  }

  .p-table :global(thead) {
    background: var(--p-surface);
  }

  .p-table :global(th),
  .p-table :global(td) {
    padding: 0.625rem 0.875rem;
    border-bottom: 1px solid var(--p-border);
    text-align: left;
    vertical-align: top;
  }

  .p-table :global(th) {
    border-bottom-color: var(--p-border-strong);
    font-size: var(--p-text-xs);
    font-weight: 600;
    letter-spacing: var(--p-tracking-kicker);
    text-transform: uppercase;
    color: var(--p-fg-muted);
    white-space: nowrap;
  }

  .p-table :global(tbody tr:last-child td) {
    border-bottom: 0;
  }

  .p-table :global(tbody tr) {
    transition: background-color var(--p-dur) var(--p-ease);
  }

  .p-table :global(tbody tr:hover) {
    background: color-mix(in oklab, var(--p-surface) 60%, transparent);
  }

  .p-table :global(td br) {
    display: block;
    content: '';
    margin-top: 0.25rem;
  }
</style>

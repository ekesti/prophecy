<!--
  @component
  Comark `table` override: responsive horizontal scroll wrapper with crisp
  hairlines and clean multi-line (`<br>`) cell alignment.
-->
<script lang="ts">
  import type { Snippet } from 'svelte'

  import { scrollFade } from '../../../ui'

  export interface Props {
    readonly class?: string
    readonly children?: Snippet
    readonly [key: string]: unknown
  }

  let { class: className = '', children, ...rest }: Props = $props()
</script>

<div class="p-table-wrap" {@attach scrollFade(28)}>
  <table class="p-table {className}" {...rest}>
    {@render children?.()}
  </table>
</div>

<style>
  .p-table-wrap {
    container-type: inline-size;
    margin: 1rem 0 1.5rem;
    overflow-x: auto;
    border-bottom: 1px solid var(--p-border);
  }

  .p-table {
    width: 100%;
    overflow-wrap: normal;
    margin: 0;
    border-collapse: collapse;
    font-size: var(--p-text-sm);
    line-height: 1.55;
    font-variant-numeric: tabular-nums;
  }

  .p-table :global(th),
  .p-table :global(td) {
    padding: 0.6875rem 1rem 0.6875rem 0;
    border-bottom: 1px solid var(--p-border);
    text-align: left;
    vertical-align: top;
  }

  .p-table :global(th) {
    border-bottom-color: var(--p-border-strong);
    font-size: 0.8125rem;
    font-weight: 600;
    color: var(--p-fg-muted);
    white-space: nowrap;
  }

  .p-table :global(tbody tr:last-child td) {
    border-bottom: 0;
  }

  .p-table :global(tbody td:first-child) {
    font-weight: 500;
    color: var(--p-fg);
  }

  .p-table :global(td code) {
    font-size: 0.8125rem;
    color: var(--p-body);
    overflow-wrap: normal;
  }

  .p-table :global(td:first-child code) {
    font-weight: 500;
    color: inherit;
  }

  @container (width >= 39rem) {
    .p-table :global(td:first-child) {
      width: 20%;
    }

    .p-table :global(td:nth-child(3):last-child) {
      width: 50%;
    }

    .p-table :global(td:nth-child(4):last-child) {
      width: 40%;
    }

    .p-table :global(td:not(:last-child)) {
      text-wrap: balance;
    }
  }

  .p-table :global(tr > :last-child) {
    padding-right: 0;
  }

  .p-table :global(td br) {
    display: block;
    content: '';
    margin-top: 0.25rem;
  }

  @container (width < 39rem) {
    .p-table:has(:global(td[data-column])),
    .p-table :global(tbody:has(td[data-column])) {
      display: block;
    }

    .p-table :global(thead:has(+ tbody td[data-column])) {
      position: absolute;
      width: 1px;
      height: 1px;
      overflow: hidden;
      clip-path: inset(50%);
    }

    .p-table :global(tr:has(td[data-column])) {
      display: grid;
      grid-template-columns: minmax(0, 1fr);
      gap: 0.25rem;
      padding-block: 0.875rem;
      border-top: 1px solid var(--p-border);
    }

    .p-table :global(td[data-column]) {
      --label: clamp(5.25rem, 29cqi, 7.5rem);
      display: flow-root;
      padding: 0 0 0 var(--label);
      border: 0;
      min-width: 0;
      overflow-wrap: anywhere;
    }

    .p-table :global(td[data-column])::before {
      content: attr(data-column);
      float: left;
      width: var(--label);
      margin-left: calc(-1 * var(--label));
      padding-right: 0.5rem;
      font: 500 0.8125rem / 1.55 var(--p-font-sans);
      color: var(--p-fg-muted);
    }

    .p-table :global(td[data-column] code) {
      overflow-wrap: anywhere;
    }
  }
</style>

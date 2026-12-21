<!--
  @component
  Single numbered step inside `<Steps>`. Uses CSS counters for zero-JS SSR
  numbering with tabular numerals on the vertical rail.
-->
<script lang="ts">
  import type { Snippet } from 'svelte'

  export interface Props {
    readonly title?: string
    readonly class?: string
    readonly children?: Snippet
  }

  let { title, class: className = '', children }: Props = $props()
</script>

<li class="p-step {className}">
  <span class="p-step-node" aria-hidden="true"></span>
  <div class="p-step-content">
    {#if title}
      <div class="p-step-title">{title}</div>
    {/if}
    <div class="p-step-body">
      {@render children?.()}
    </div>
  </div>
</li>

<style>
  .p-step {
    counter-increment: p-step;
    position: relative;
    margin: 0;
    padding: 0 0 1.875rem 2.875rem;
  }

  .p-step:last-child {
    padding-bottom: 0;
  }

  .p-step-node {
    position: absolute;
    top: -0.125rem;
    left: 0;
    display: grid;
    place-items: center;
    width: 2rem;
    height: 2rem;
    color: var(--p-accent);
    font: 500 0.8125rem / 1 var(--p-font-mono);
    font-variant-numeric: tabular-nums;
  }

  .p-step-node::before {
    content: counter(p-step, decimal-leading-zero);
  }

  .p-step-content {
    min-width: 0;
  }

  .p-step-title {
    margin-bottom: 0.375rem;
    padding-top: 0.125rem;
    font-family: var(--p-font-sans);
    font-size: 1.0625rem;
    font-weight: 600;
    line-height: 1.3;
    letter-spacing: -0.01em;
    color: var(--p-fg);
  }

  .p-step-body :global(> p) {
    margin: 0 0 0.75rem;
  }

  .p-step-body :global(> .p-code) {
    margin: 0.875rem 0;
  }

  .p-step-body :global(> :first-child) {
    margin-top: 0;
  }

  .p-step-body :global(> :last-child) {
    margin-bottom: 0;
  }
</style>

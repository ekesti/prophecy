<!--
  @component
  Single numbered step inside `<Steps>`. Uses CSS counters for zero-JS SSR
  numbering with tabular numerals on the vertical rail.
-->
<script lang="ts">
  import type { Snippet } from 'svelte'

  interface Props {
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
    padding: 0 0 1.5rem 2.625rem;
  }

  .p-step:last-child {
    padding-bottom: 0;
  }

  .p-step-node {
    position: absolute;
    top: 0.05rem;
    left: 0;
    display: grid;
    place-items: center;
    width: 1.75rem;
    height: 1.75rem;
    border: 1px solid var(--p-border-strong);
    border-radius: 50%;
    background: var(--p-bg);
    color: var(--p-fg-muted);
    font-family: var(--p-font-mono);
    font-size: var(--p-text-xs);
    font-weight: 600;
    font-variant-numeric: tabular-nums;
    transition:
      border-color var(--p-dur) var(--p-ease),
      background-color var(--p-dur) var(--p-ease),
      color var(--p-dur) var(--p-ease);
  }

  .p-step-node::before {
    content: counter(p-step);
  }

  .p-step:hover .p-step-node {
    border-color: var(--p-accent);
    background: var(--p-accent);
    color: var(--p-accent-fg);
  }

  .p-step-content {
    min-width: 0;
  }

  .p-step-title {
    margin-bottom: 0.375rem;
    padding-top: 0.125rem;
    font-family: var(--p-font-sans);
    font-size: 1.03125rem;
    font-weight: 700;
    line-height: 1.35;
    letter-spacing: -0.01em;
    color: var(--p-fg);
  }

  .p-step-body :global(> :first-child) {
    margin-top: 0;
  }

  .p-step-body :global(> :last-child) {
    margin-bottom: 0;
  }
</style>

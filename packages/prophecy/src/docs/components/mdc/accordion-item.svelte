<!--
  @component
  Progressive-enhancement disclosure item built on native `<details>` and
  `<summary>`. Works identically with zero client JavaScript.
-->
<script lang="ts">
  import type { Snippet } from 'svelte'

  import { toBool } from '../context.ts'
  import Icon from '../icon.svelte'

  interface Props {
    readonly title: string
    readonly open?: boolean | string
    readonly name?: string
    readonly class?: string
    readonly children?: Snippet
  }

  let {
    title,
    open,
    name,
    class: className = '',
    children,
  }: Props = $props()

  const isOpen = $derived(toBool(open, false))
</script>

<details
  class="p-accordion-item {className}"
  open={isOpen || undefined}
  {name}
>
  <summary class="p-accordion-trigger">
    <Icon name="chevron" size={15} class="p-accordion-chevron" />
    <span class="p-accordion-title">{title}</span>
  </summary>
  <div class="p-accordion-body">
    {@render children?.()}
  </div>
</details>

<style>
  .p-accordion-item {
    margin: 1rem 0;
    border: 1px solid var(--p-border);
    border-radius: var(--p-radius-sm);
    background: var(--p-bg);
  }

  .p-accordion-trigger {
    display: flex;
    align-items: center;
    gap: 0.5rem;
    padding: 0.75rem 1rem;
    list-style: none;
    cursor: pointer;
    user-select: none;
    font-family: var(--p-font-sans);
    font-size: 0.9375rem;
    font-weight: 600;
    line-height: 1.4;
    color: var(--p-fg);
    transition: background-color var(--p-dur) var(--p-ease);
  }

  .p-accordion-trigger::-webkit-details-marker {
    display: none;
  }

  .p-accordion-trigger:hover {
    background: var(--p-surface);
  }

  .p-accordion-item :global(.p-accordion-chevron) {
    color: var(--p-fg-muted);
    transition:
      rotate var(--p-dur) var(--p-ease),
      color var(--p-dur) var(--p-ease);
  }

  .p-accordion-item[open]
    > .p-accordion-trigger
    :global(.p-accordion-chevron) {
    rotate: 90deg;
    color: var(--p-accent);
  }

  .p-accordion-title {
    min-width: 0;
  }

  .p-accordion-body {
    padding: 0 1rem 0.9375rem 2.45rem;
    font-size: 0.9375rem;
    line-height: 1.65;
    color: var(--p-fg-muted);
  }

  .p-accordion-body :global(> :first-child) {
    margin-top: 0;
  }

  .p-accordion-body :global(> :last-child) {
    margin-bottom: 0;
  }
</style>

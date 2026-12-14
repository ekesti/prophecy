<!--
  @component
  Comark `blockquote` override: upgrades GitHub alerts (`as="note|tip|..."`)
  directly into `Callout`, otherwise renders an editorial left-ruled quote.
-->
<script lang="ts">
  import type { Snippet } from 'svelte'

  import { parseCalloutType } from '../context.ts'
  import Callout from '../mdc/callout.svelte'

  interface Props {
    readonly as?: string
    readonly title?: string
    readonly class?: string
    readonly children?: Snippet
    readonly [key: string]: unknown
  }

  let {
    as,
    title,
    class: className = '',
    children,
    ...rest
  }: Props = $props()

  const alertType = $derived(parseCalloutType(as))
</script>

{#if alertType}
  <Callout type={alertType} {title} class={className}>
    {@render children?.()}
  </Callout>
{:else}
  <blockquote class="p-blockquote {className}" {...rest}>
    {@render children?.()}
  </blockquote>
{/if}

<style>
  .p-blockquote {
    margin: 1.5rem 0;
    padding: 0.25rem 0 0.25rem 1.25rem;
    border-left: 3px solid var(--p-border-strong);
    color: var(--p-fg-muted);
    font-style: italic;
  }

  .p-blockquote :global(> :first-child) {
    margin-top: 0;
  }

  .p-blockquote :global(> :last-child) {
    margin-bottom: 0;
  }
</style>

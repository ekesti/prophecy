<!--
  @component
  Comark `blockquote` override: upgrades GitHub alerts (`as="note|tip|..."`)
  directly into `Callout`, otherwise renders an editorial left-ruled quote.
-->
<script lang="ts">
  import type { Snippet } from 'svelte'

  import { parseCalloutType } from '../context'
  import Callout from '../mdc/callout.svelte'

  export interface Props {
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
    padding-left: 1.125rem;
    border-left: 2px solid var(--p-border-strong);
    color: var(--p-fg-muted);
  }

  .p-blockquote :global(> :first-child) {
    margin-top: 0;
  }

  .p-blockquote :global(> :last-child) {
    margin-bottom: 0;
  }
</style>

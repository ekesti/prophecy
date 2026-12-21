<!--
  @component
  Numbered vertical rail for sequential procedures, echoing Ekesti's
  `timeline.svelte` rail motif with tabular step numerals.
-->
<script lang="ts">
  import type { Snippet } from 'svelte'

  export interface Props {
    readonly class?: string
    readonly children?: Snippet
  }

  let { class: className = '', children }: Props = $props()
</script>

<ol class="p-steps {className}">
  {@render children?.()}
</ol>

<style>
  .p-steps {
    counter-reset: p-step;
    position: relative;
    margin: 1.75rem 0;
    padding: 0;
    list-style: none;
  }

  .p-steps :global(> .p-step:not(:last-child))::before {
    content: '';
    position: absolute;
    top: 1.875rem;
    bottom: 0;
    left: 1rem;
    width: 1px;
    background: var(--p-border);
  }
</style>

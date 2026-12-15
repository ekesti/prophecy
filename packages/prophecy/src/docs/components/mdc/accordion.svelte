<!--
  @component
  Container grouping `<AccordionItem>` disclosures into a single archival
  hairline frame with shared internal dividers.
-->
<script lang="ts">
  import type { Snippet } from 'svelte'

  interface Props {
    readonly class?: string
    readonly children?: Snippet
  }

  let { class: className = '', children }: Props = $props()
</script>

<div class="p-accordion {className}">
  {@render children?.()}
</div>

<style>
  .p-accordion {
    margin: 1.5rem 0;
    border-block: 1px solid var(--p-border);
  }

  .p-accordion :global(.p-accordion-item) {
    margin: 0;
    border: 0;
  }

  .p-accordion :global(.p-accordion-item + .p-accordion-item) {
    border-top: 1px solid var(--p-border);
  }
</style>

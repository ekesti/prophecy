<!--
  @component
  Responsive 2- or 3-column card grid for documentation overview links.
-->
<script lang="ts">
  import type { Snippet } from 'svelte'

  export interface Props {
    readonly cols?: 2 | 3 | '2' | '3'
    readonly class?: string
    readonly children?: Snippet
  }

  let { cols = 2, class: className = '', children }: Props = $props()

  const columns = $derived(Number(cols) === 3 ? 3 : 2)
</script>

<div class="p-cards {className}" style:--p-cards-cols={columns}>
  {@render children?.()}
</div>

<style>
  .p-cards {
    display: grid;
    grid-template-columns: repeat(var(--p-cards-cols, 2), minmax(0, 1fr));
    gap: 0.75rem;
    margin: 1.5rem 0;
  }

  @container article (width < 39rem) {
    .p-cards {
      grid-template-columns: 1fr;
    }
  }
</style>

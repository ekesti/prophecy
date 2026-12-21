<!--
  @component
  Generic footer slab shell driven by `.p-footer-slab` and CSS custom properties.
-->
<script lang="ts">
  import type { Snippet } from 'svelte'

  export interface Props {
    readonly start: Snippet
    readonly end?: Snippet
    readonly class?: string
    readonly label?: string
  }

  let { start, end, class: className = '', label }: Props = $props()
</script>

<footer class="p-footer {className}" aria-label={label}>
  <div class="p-footer-slab" class:is-single={!end}>
    <div class="p-footer-start">{@render start()}</div>
    {#if end}
      <div class="p-footer-end">{@render end()}</div>
    {/if}
  </div>
</footer>

<style>
  .p-footer {
    width: 100%;
  }

  .p-footer-slab.is-single {
    grid-template-columns: 1fr;
  }

  .p-footer-start {
    min-width: 0;
  }

  .p-footer-end {
    justify-self: end;
    min-width: 0;
    white-space: nowrap;
  }
</style>

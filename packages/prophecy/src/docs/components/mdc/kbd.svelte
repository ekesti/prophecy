<!--
  @component
  Tactile keyboard keycap chip inspired by Ekesti's `.key.field kbd`.
  Handles inline children, `value`, or a multi-key `keys` array.
-->
<script lang="ts">
  import type { Snippet } from 'svelte'

  interface Props {
    readonly value?: string
    readonly keys?: readonly string[]
    readonly class?: string
    readonly children?: Snippet
  }

  let { value, keys, class: className = '', children }: Props = $props()
</script>

{#if keys && keys.length > 0}
  <span class="p-kbd-group {className}">
    {#each keys as key, idx (`${key}-${idx}`)}
      <kbd class="p-kbd">{key}</kbd>
    {/each}
  </span>
{:else}
  <kbd class="p-kbd {className}">
    {#if value !== undefined}
      {value}
    {:else}
      {@render children?.()}
    {/if}
  </kbd>
{/if}

<style>
  .p-kbd-group {
    display: inline-flex;
    align-items: center;
    gap: 0.25rem;
    vertical-align: baseline;
  }

  .p-kbd {
    display: inline-flex;
    align-items: center;
    justify-content: center;
    min-width: 1.45em;
    padding: 0.1em 0.42em;
    border: 1px solid var(--p-border-strong);
    border-radius: var(--p-radius-sm);
    background: var(--p-surface);
    box-shadow: inset 0 -1px 0 var(--p-border-strong);
    color: var(--p-fg);
    font-family: var(--p-font-mono);
    font-size: 0.78em;
    font-weight: 500;
    line-height: 1.35;
    white-space: nowrap;
  }
</style>

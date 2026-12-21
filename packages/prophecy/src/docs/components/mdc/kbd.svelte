<!--
  @component
  Tactile keyboard keycap chip inspired by Ekesti's `.key.field kbd`.
  Handles inline children, `value`, or a multi-key `keys` array.
-->
<script lang="ts">
  import type { Snippet } from 'svelte'

  export interface Props {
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
    display: inline;
    vertical-align: baseline;
  }

  .p-kbd-group .p-kbd + .p-kbd {
    margin-inline-start: 0.25rem;
  }

  .p-kbd {
    display: inline-block;
    flex: none;
    min-width: 1.55em;
    max-width: 100%;
    padding: 0.1em 0.4em;
    border: 1px solid var(--p-keycap-border);
    border-radius: var(--p-radius-xs);
    background: var(--p-keycap-bg);
    box-shadow: 0 1px 0 var(--p-keycap-border);
    color: var(--p-keycap-fg);
    font-family: var(--p-font-mono);
    font-size: 0.78em;
    font-weight: 500;
    line-height: 1.3;
    text-align: center;
    vertical-align: 0.05em;
    white-space: nowrap;
  }
</style>

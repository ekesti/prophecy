<!--
  @component
  Minimal reusable `<kbd>` chip built on `.p-kbd`. Supports a single keycap,
  children, or a multi-key `keys` array, with an `inline` modifier for prose.
-->
<script lang="ts">
  import type { Snippet } from 'svelte'

  export interface Props {
    readonly value?: string
    readonly keys?: readonly string[]
    readonly inline?: boolean
    readonly class?: string
    readonly children?: Snippet
  }

  let {
    value,
    keys,
    inline = false,
    class: className = '',
    children,
  }: Props = $props()

  const chipClass = $derived(inline ? 'p-kbd p-kbd-inline' : 'p-kbd')
</script>

{#if keys && keys.length > 0}
  <span class="p-kbd-group {className}">
    {#each keys as key, idx (`${key}-${idx}`)}
      <kbd class={chipClass}>{key}</kbd>
    {/each}
  </span>
{:else}
  <kbd class="{chipClass} {className}">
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
    align-items: baseline;
    gap: 0.25rem;
    flex: none;
    white-space: nowrap;
  }

  .p-kbd-inline {
    display: inline-block;
    min-width: 0;
    height: auto;
    padding: 0.1em 0.42em;
    border: 1px solid var(--p-border, var(--p-key-ring));
    border-bottom-width: 2px;
    background: var(--p-code-bg, var(--p-key-bg));
    box-shadow: none;
    color: var(--p-body, var(--p-key-fg));
    font-size: 0.78em;
    line-height: 1.35;
    white-space: nowrap;
  }
</style>

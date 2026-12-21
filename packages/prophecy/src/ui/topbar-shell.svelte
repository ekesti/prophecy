<!--
  @component
  Generic top bar slab shell driven by `.p-bar-slab` and CSS custom properties.
-->
<script lang="ts">
  import type { Snippet } from 'svelte'

  export interface Props {
    readonly brand: Snippet
    readonly nav?: Snippet
    readonly actions?: Snippet
    readonly class?: string
    readonly label?: string
  }

  let {
    brand,
    nav,
    actions,
    class: className = '',
    label,
  }: Props = $props()
</script>

<header class="p-topbar {className}" aria-label={label}>
  <div class="p-bar-slab">
    <div class="p-topbar-brand">{@render brand()}</div>
    {#if nav}
      <div class="p-topbar-nav">{@render nav()}</div>
    {/if}
    {#if actions}
      <div class="p-topbar-actions">{@render actions()}</div>
    {/if}
  </div>
</header>

<style>
  /* A default only: a site's own header sizes the bar as it needs. */
  :where(.p-topbar) {
    width: 100%;
  }

  .p-topbar-brand {
    display: flex;
    align-items: center;
    gap: 10px;
    flex: none;
    min-width: 0;
    white-space: nowrap;
  }

  .p-topbar-nav {
    display: flex;
    align-items: center;
    gap: 8px;
    min-width: 0;
    white-space: nowrap;
  }

  .p-topbar-actions {
    display: flex;
    align-items: center;
    flex: none;
    gap: 8px;
    margin-left: auto;
    white-space: nowrap;
  }
</style>

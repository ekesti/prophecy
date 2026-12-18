<!--
  @component
  Accessible dropdown/popover shell with outside-click dismissal, Escape
  handling with focus return, and an optional rotating chevron icon.
-->
<script lang="ts">
  import ChevronDown from '@lucide/svelte/icons/chevron-down'
  import type { Snippet } from 'svelte'

  interface DropdownSlotProps {
    readonly open: boolean
    readonly toggle: () => void
    readonly close: () => void
  }

  interface MenuSlotProps {
    readonly close: () => void
  }

  interface Props {
    readonly label: string
    readonly menuLabel?: string
    readonly open?: boolean
    readonly align?: 'start' | 'end'
    readonly showChevron?: boolean
    readonly chevronSize?: number
    readonly class?: string
    readonly triggerClass?: string
    readonly menuClass?: string
    readonly trigger: Snippet<[DropdownSlotProps]>
    readonly menu: Snippet<[MenuSlotProps]>
  }

  let {
    label,
    menuLabel,
    open = $bindable(false),
    align = 'end',
    showChevron = true,
    chevronSize = 13,
    class: className = '',
    triggerClass = '',
    menuClass = '',
    trigger,
    menu,
  }: Props = $props()

  let rootEl = $state<HTMLDivElement | undefined>(undefined)
  let triggerEl = $state<HTMLButtonElement | undefined>(undefined)

  const resolvedMenuLabel = $derived(menuLabel ?? label)

  function toggle(): void {
    open = !open
  }

  function close(): void {
    open = false
  }

  function handleWindowClick(event: MouseEvent): void {
    if (!open || !rootEl) return
    if (!rootEl.contains(event.target as Node | null)) open = false
  }

  function handleWindowKeydown(event: KeyboardEvent): void {
    if (!open || event.key !== 'Escape') return
    open = false
    triggerEl?.focus()
  }
</script>

<svelte:window
  onclick={handleWindowClick}
  onkeydown={handleWindowKeydown}
/>

<div class="p-dropdown {className}" bind:this={rootEl}>
  <button
    bind:this={triggerEl}
    type="button"
    class="p-dropdown-trigger {triggerClass}"
    aria-label={label}
    aria-expanded={open}
    aria-haspopup="menu"
    onclick={toggle}
  >
    {@render trigger({ open, toggle, close })}
    {#if showChevron}
      <ChevronDown
        size={chevronSize}
        strokeWidth={2}
        class="p-dropdown-caret {open ? 'is-open' : ''}"
        aria-hidden="true"
      />
    {/if}
  </button>

  {#if open}
    <ul
      class="p-dropdown-menu is-{align} {menuClass}"
      role="menu"
      aria-label={resolvedMenuLabel}
    >
      {@render menu({ close })}
    </ul>
  {/if}
</div>

<style>
  .p-dropdown {
    position: relative;
    display: inline-flex;
    flex: none;
  }

  .p-dropdown-trigger {
    display: inline-flex;
    align-items: center;
    flex: none;
    gap: 0.35rem;
    white-space: nowrap;
    cursor: pointer;
  }

  .p-dropdown-trigger :global(.p-dropdown-caret) {
    display: block;
    flex: none;
    transition: rotate var(--p-dur, 180ms) var(--p-settle, ease);
  }

  .p-dropdown-trigger :global(.p-dropdown-caret.is-open) {
    rotate: 180deg;
  }

  .p-dropdown-menu {
    position: absolute;
    top: calc(100% + 0.5rem);
    z-index: 100;
    box-sizing: border-box;
    width: max-content;
    min-width: max(100%, 10rem);
    max-width: min(22rem, calc(100vw - 1.5rem));
    margin: 0;
    padding: 0.375rem;
    overflow-x: auto;
    list-style: none;
    border: 1px solid
      var(--p-menu-border, var(--p-border-strong, var(--p-key-ring)));
    border-radius: var(--p-radius-md, 8px);
    background: var(--p-menu-bg, var(--p-bg, var(--p-bar-bg)));
    color: var(--p-menu-fg, var(--p-fg, var(--p-bar-fg)));
    box-shadow: var(
      --p-menu-shadow,
      var(--p-elevation, 0 4px 12px #1716141f, 0 16px 40px #17161438)
    );
    animation: p-dropdown-in var(--p-dur, 160ms) var(--p-respond, ease);
  }

  .p-dropdown-menu.is-start {
    left: 0;
  }

  .p-dropdown-menu.is-end {
    right: 0;
  }

  @keyframes p-dropdown-in {
    from {
      opacity: 0;
      translate: 0 -4px;
    }
  }

  @media (prefers-reduced-motion: reduce) {
    .p-dropdown-menu {
      animation: none;
    }
  }
</style>

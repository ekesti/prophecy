<!--
  @component
  Accessible WAI-ARIA menu button dropdown with keyboard navigation,
  outside-click dismissal, viewport-safe placement, reduced-motion support,
  and an optional rotating chevron icon.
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
    readonly placement?: 'bottom' | 'top'
    readonly showChevron?: boolean
    readonly chevronSize?: number
    readonly class?: string
    readonly triggerClass?: string
    readonly menuClass?: string
    readonly trigger: Snippet<[DropdownSlotProps]>
    readonly menu: Snippet<[MenuSlotProps]>
  }

  const VIEWPORT_MARGIN = 12
  const TRIGGER_TOGGLE_KEYS = new Set(['Enter', ' '])
  const NATIVE_MENUITEM_SELECTOR =
    'a[href], button, input:not([type="hidden"]), select, textarea, summary'

  let {
    label,
    menuLabel,
    open = $bindable(false),
    align = 'end',
    placement = 'bottom',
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
  let menuEl = $state<HTMLUListElement | undefined>(undefined)
  let pendingFocus = $state<'first' | 'last' | null>(null)
  let alignOverride = $state<'start' | 'end' | null>(null)
  let placementOverride = $state<'bottom' | 'top' | null>(null)
  let shiftX = $state(0)

  const uid = $props.id()
  const menuId = `${uid}-menu`
  const resolvedMenuLabel = $derived(menuLabel ?? label)
  const effectiveAlign = $derived(alignOverride ?? align)
  const effectivePlacement = $derived(placementOverride ?? placement)

  function isElementDisabled(el: HTMLElement): boolean {
    if (el.getAttribute('aria-disabled') === 'true') return true
    return 'disabled' in el && Boolean((el as HTMLButtonElement).disabled)
  }

  function isElementVisible(el: HTMLElement): boolean {
    if (el.hidden || el.closest('[hidden], [inert]')) return false
    const { display, visibility } = getComputedStyle(el)

    return display !== 'none' && visibility !== 'hidden'
  }

  function isFocusableMenuItem(el: HTMLElement): boolean {
    if (isElementDisabled(el) || !isElementVisible(el)) return false
    return (
      el.hasAttribute('tabindex') || el.matches(NATIVE_MENUITEM_SELECTOR)
    )
  }

  function getMenuItems(): HTMLElement[] {
    if (!menuEl) return []
    return [
      ...menuEl.querySelectorAll<HTMLElement>('[role="menuitem"]'),
    ].filter(isFocusableMenuItem)
  }

  function focusMenuEdge(edge: 'first' | 'last'): void {
    const items = getMenuItems()

    if (items.length === 0) return
    const target = edge === 'first' ? items[0] : items.at(-1)

    target?.focus()
  }

  function nextMenuIndex(
    index: number,
    delta: 1 | -1,
    length: number,
  ): number {
    if (index === -1) return delta > 0 ? 0 : length - 1
    return (index + delta + length) % length
  }

  function stepMenuFocus(delta: 1 | -1): void {
    const items = getMenuItems()

    if (items.length === 0) return
    const active =
      document.activeElement instanceof Element
        ? document.activeElement.closest<HTMLElement>('[role="menuitem"]')
        : null
    const index = active ? items.indexOf(active) : -1

    items[nextMenuIndex(index, delta, items.length)]?.focus()
  }

  function pickAlign(
    preferred: 'start' | 'end',
    root: DOMRect,
    width: number,
    viewportWidth: number,
  ): 'start' | 'end' {
    const startOverflow = Math.max(
      0,
      root.left + width - (viewportWidth - VIEWPORT_MARGIN),
    )
    const endOverflow = Math.max(0, VIEWPORT_MARGIN - (root.right - width))

    if (preferred === 'start') {
      return endOverflow < startOverflow ? 'end' : 'start'
    }
    return startOverflow < endOverflow ? 'start' : 'end'
  }

  function computeMenuShift(
    side: 'start' | 'end',
    root: DOMRect,
    width: number,
    viewportWidth: number,
  ): number {
    const naturalLeft = side === 'start' ? root.left : root.right - width
    const maxLeft = Math.max(
      VIEWPORT_MARGIN,
      viewportWidth - VIEWPORT_MARGIN - width,
    )
    const clamped = Math.min(
      Math.max(naturalLeft, VIEWPORT_MARGIN),
      maxLeft,
    )

    return Math.round(clamped - naturalLeft)
  }

  function pickPlacement(
    preferred: 'bottom' | 'top',
    root: DOMRect,
    height: number,
    viewportHeight: number,
  ): 'bottom' | 'top' {
    const bottomOverflow = Math.max(
      0,
      root.bottom + height + VIEWPORT_MARGIN - viewportHeight,
    )
    const topOverflow = Math.max(0, VIEWPORT_MARGIN - (root.top - height))

    if (preferred === 'top') {
      return bottomOverflow < topOverflow ? 'bottom' : 'top'
    }
    return topOverflow < bottomOverflow ? 'top' : 'bottom'
  }

  function updatePosition(): void {
    if (!open || !rootEl || !menuEl) return
    const rootRect = rootEl.getBoundingClientRect()
    const { width, height } = menuEl.getBoundingClientRect()
    const nextAlign = pickAlign(align, rootRect, width, window.innerWidth)

    alignOverride = nextAlign
    placementOverride = pickPlacement(
      placement,
      rootRect,
      height,
      window.innerHeight,
    )
    shiftX = computeMenuShift(nextAlign, rootRect, width, window.innerWidth)
  }

  $effect(() => {
    if (!open) {
      alignOverride = null
      placementOverride = null
      shiftX = 0
      pendingFocus = null
      return
    }
    if (!menuEl) return
    updatePosition()
    if (!pendingFocus) return
    const edge = pendingFocus

    pendingFocus = null
    focusMenuEdge(edge)
  })

  function toggle(): void {
    open = !open
  }

  function close(): void {
    open = false
  }

  function closeAndRestore(): void {
    open = false
    triggerEl?.focus()
  }

  function openAndFocus(edge: 'first' | 'last'): void {
    if (open) {
      focusMenuEdge(edge)
      return
    }
    pendingFocus = edge
    open = true
  }

  function handleTriggerToggleKey(event: KeyboardEvent): void {
    event.preventDefault()
    if (open) {
      open = false
      return
    }
    openAndFocus('first')
  }

  function handleTriggerKeydown(event: KeyboardEvent): void {
    if (event.key === 'ArrowDown') {
      event.preventDefault()
      openAndFocus('first')
      return
    }
    if (event.key === 'ArrowUp') {
      event.preventDefault()
      openAndFocus('last')
      return
    }
    if (TRIGGER_TOGGLE_KEYS.has(event.key)) {
      handleTriggerToggleKey(event)
    }
  }

  const MENU_NAV_ACTIONS: Readonly<Record<string, () => void>> = {
    ArrowDown: () => stepMenuFocus(1),
    ArrowUp: () => stepMenuFocus(-1),
    Home: () => focusMenuEdge('first'),
    End: () => focusMenuEdge('last'),
  }

  function handleMenuKeydown(event: KeyboardEvent): void {
    if (event.key === 'Escape') {
      event.preventDefault()
      event.stopPropagation()
      closeAndRestore()
      return
    }
    if (event.key === 'Tab') {
      triggerEl?.focus()
      open = false
      return
    }
    const action = MENU_NAV_ACTIONS[event.key]

    if (!action) return
    event.preventDefault()
    action()
  }

  function handleWindowClick(event: MouseEvent): void {
    if (!open || !rootEl) return
    if (!rootEl.contains(event.target as Node | null)) open = false
  }

  function handleWindowKeydown(event: KeyboardEvent): void {
    if (!open || event.key !== 'Escape') return
    event.preventDefault()
    closeAndRestore()
  }
</script>

<svelte:window
  onclick={handleWindowClick}
  onkeydown={handleWindowKeydown}
  onresize={updatePosition}
/>

<div
  class="p-dropdown {className}"
  data-placement={effectivePlacement}
  bind:this={rootEl}
>
  <button
    bind:this={triggerEl}
    type="button"
    class="p-dropdown-trigger {triggerClass}"
    aria-label={label}
    aria-expanded={open}
    aria-haspopup="menu"
    aria-controls={open ? menuId : undefined}
    onclick={toggle}
    onkeydown={handleTriggerKeydown}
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
      bind:this={menuEl}
      id={menuId}
      class="p-dropdown-menu is-{effectiveAlign} is-{effectivePlacement} {menuClass}"
      style:--p-menu-shift="{shiftX}px"
      role="menu"
      aria-label={resolvedMenuLabel}
      onkeydown={handleMenuKeydown}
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
    --p-dropdown-enter-y: -4px;
    transform: translateX(var(--p-menu-shift, 0px));
    animation: p-dropdown-in var(--p-dur, 160ms) var(--p-respond, ease);
  }

  .p-dropdown-menu.is-top {
    top: auto;
    bottom: calc(100% + 0.5rem);
    --p-dropdown-enter-y: 4px;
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
      translate: 0 var(--p-dropdown-enter-y, -4px);
    }
  }

  @media (prefers-reduced-motion: reduce) {
    .p-dropdown-trigger :global(.p-dropdown-caret) {
      transition: none;
    }

    .p-dropdown-menu {
      animation: none;
      transition: none;
    }
  }
</style>

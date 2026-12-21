<!--
  @component
  Accessible WAI-ARIA menu button dropdown with keyboard navigation,
  outside-click dismissal, viewport-safe placement, reduced-motion support,
  and an optional rotating chevron icon.
-->
<script lang="ts">
  import ChevronDown from '@lucide/svelte/icons/chevron-down'
  import type { Snippet } from 'svelte'

  import { scrollFade } from './scroll-fade'

  export interface DropdownSlotProps {
    readonly open: boolean
    readonly toggle: () => void
    readonly close: () => void
  }

  export interface MenuSlotProps {
    readonly close: () => void
  }

  export interface Props {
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

  function is_element_disabled(el: HTMLElement): boolean {
    if (el.getAttribute('aria-disabled') === 'true') return true
    return 'disabled' in el && Boolean((el as HTMLButtonElement).disabled)
  }

  function is_element_visible(el: HTMLElement): boolean {
    if (el.hidden || el.closest('[hidden], [inert]')) return false
    const { display, visibility } = getComputedStyle(el)

    return display !== 'none' && visibility !== 'hidden'
  }

  function is_focusable_menu_item(el: HTMLElement): boolean {
    if (is_element_disabled(el) || !is_element_visible(el)) return false
    return (
      el.hasAttribute('tabindex') || el.matches(NATIVE_MENUITEM_SELECTOR)
    )
  }

  function get_menu_items(): HTMLElement[] {
    if (!menuEl) return []
    return [
      ...menuEl.querySelectorAll<HTMLElement>('[role="menuitem"]'),
    ].filter(is_focusable_menu_item)
  }

  function focus_menu_edge(edge: 'first' | 'last'): void {
    const items = get_menu_items()

    if (items.length === 0) return
    const target = edge === 'first' ? items[0] : items.at(-1)

    target?.focus()
  }

  function next_menu_index(
    index: number,
    delta: 1 | -1,
    length: number,
  ): number {
    if (index === -1) return delta > 0 ? 0 : length - 1
    return (index + delta + length) % length
  }

  function step_menu_focus(delta: 1 | -1): void {
    const items = get_menu_items()

    if (items.length === 0) return
    const active =
      document.activeElement instanceof Element
        ? document.activeElement.closest<HTMLElement>('[role="menuitem"]')
        : null
    const index = active ? items.indexOf(active) : -1

    items[next_menu_index(index, delta, items.length)]?.focus()
  }

  function pick_align(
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

  function compute_menu_shift(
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

  function pick_placement(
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

  function update_position(): void {
    if (!open || !rootEl || !menuEl) return
    const rootRect = rootEl.getBoundingClientRect()
    const { width, height } = menuEl.getBoundingClientRect()
    const nextAlign = pick_align(align, rootRect, width, window.innerWidth)

    alignOverride = nextAlign
    placementOverride = pick_placement(
      placement,
      rootRect,
      height,
      window.innerHeight,
    )
    shiftX = compute_menu_shift(
      nextAlign,
      rootRect,
      width,
      window.innerWidth,
    )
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
    update_position()
    if (!pendingFocus) return
    const edge = pendingFocus

    pendingFocus = null
    focus_menu_edge(edge)
  })

  function toggle(): void {
    open = !open
  }

  function close(): void {
    open = false
  }

  function close_and_restore(): void {
    open = false
    triggerEl?.focus()
  }

  function open_and_focus(edge: 'first' | 'last'): void {
    if (open) {
      focus_menu_edge(edge)
      return
    }
    pendingFocus = edge
    open = true
  }

  function handle_trigger_toggle_key(event: KeyboardEvent): void {
    event.preventDefault()
    if (open) {
      open = false
      return
    }
    open_and_focus('first')
  }

  function handle_trigger_keydown(event: KeyboardEvent): void {
    if (event.key === 'ArrowDown') {
      event.preventDefault()
      open_and_focus('first')
      return
    }
    if (event.key === 'ArrowUp') {
      event.preventDefault()
      open_and_focus('last')
      return
    }
    if (TRIGGER_TOGGLE_KEYS.has(event.key)) {
      handle_trigger_toggle_key(event)
    }
  }

  const MENU_NAV_ACTIONS: Readonly<Record<string, () => void>> = {
    ArrowDown: () => step_menu_focus(1),
    ArrowUp: () => step_menu_focus(-1),
    Home: () => focus_menu_edge('first'),
    End: () => focus_menu_edge('last'),
  }

  function handle_menu_keydown(event: KeyboardEvent): void {
    if (event.key === 'Escape') {
      event.preventDefault()
      event.stopPropagation()
      close_and_restore()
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

  function handle_window_click(event: MouseEvent): void {
    if (!open || !rootEl) return
    if (!rootEl.contains(event.target as Node | null)) open = false
  }

  function handle_window_keydown(event: KeyboardEvent): void {
    if (!open || event.key !== 'Escape') return
    event.preventDefault()
    close_and_restore()
  }
</script>

<svelte:window
  onclick={handle_window_click}
  onkeydown={handle_window_keydown}
  onresize={update_position}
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
    onkeydown={handle_trigger_keydown}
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
      onkeydown={handle_menu_keydown}
      {@attach scrollFade(24)}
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
    padding: 0.25rem;
    overflow-x: auto;
    list-style: none;
    border: 1px solid
      var(--p-menu-border, var(--p-border-strong, var(--p-key-ring)));
    border-radius: var(--p-radius-sm, 8px);
    background: var(
      --p-menu-bg,
      var(--p-raised, var(--p-bg, var(--p-bar-bg)))
    );
    color: var(--p-menu-fg, var(--p-fg, var(--p-bar-fg)));
    box-shadow: var(
      --p-menu-shadow,
      var(--p-elevation, 0 1px 2px #1716140f, 0 4px 12px -4px #1716141a)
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

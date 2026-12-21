/**
 * Minimal computed style surface used for focusability checks without DOM
 * lib globals.
 */
export interface FocusStyleLike {
  readonly display?: string
  readonly visibility?: string
}

/**
 * Minimal focusable element surface satisfied by browser `HTMLElement`
 * instances and test mocks alike.
 */
export interface FocusableElement {
  readonly isConnected?: boolean
  readonly tabIndex?: number
  readonly disabled?: boolean
  readonly hidden?: boolean
  readonly style?: FocusStyleLike
  getAttribute?(name: string): string | null
  closest?(selector: string): unknown
  getClientRects?(): { readonly length: number }
  focus(options?: { readonly preventScroll?: boolean }): void
}

/**
 * Minimal container surface satisfied by browser `HTMLElement` / `Element`
 * instances and test mocks.
 */
export interface FocusContainer {
  querySelectorAll(selector: string): Iterable<unknown>
  contains?(node: unknown): boolean
}

/**
 * Minimal keyboard event surface satisfied by browser `KeyboardEvent`
 * instances and test mocks.
 */
export interface FocusKeyEvent {
  readonly key: string
  readonly shiftKey?: boolean
  preventDefault(): void
}

/**
 * Minimal body element surface used for ref-counted scroll locking.
 */
export interface FocusBodyElement {
  readonly style: {
    overflow: string
  }
}

/**
 * Minimal document/window host surface so callers and tests work cleanly
 * without DOM lib globals.
 */
export interface FocusTrapHost {
  readonly document?: {
    readonly activeElement?: unknown
    readonly body?: FocusBodyElement | null
  }
  getComputedStyle?(element: FocusableElement): FocusStyleLike
}

/**
 * Controller that captures the active element on open and restores focus
 * safely on close.
 */
export interface FocusRestorer {
  /**
   * Captures the currently active element (or an explicit target) to
   * restore later.
   */
  capture(target?: FocusableElement | null): void
  /**
   * Restores focus to the captured element if it is still connected to the
   * document, then clears the stored reference.
   *
   * @returns `true` if focus was restored, otherwise `false`.
   */
  restore(): boolean
}

interface _ScrollLockState {
  count: number
  readonly previousOverflow: string
}

const FOCUSABLE_SELECTOR = [
  'a[href]',
  'area[href]',
  'button:not([disabled])',
  'input:not([disabled]):not([type="hidden"])',
  'select:not([disabled])',
  'textarea:not([disabled])',
  'iframe',
  'object',
  'embed',
  'audio[controls]',
  'video[controls]',
  'summary',
  '[contenteditable]:not([contenteditable="false"])',
  '[tabindex]:not([tabindex="-1"])',
].join(', ')

const scrollLocks = new WeakMap<object, _ScrollLockState>()

function default_host(): FocusTrapHost {
  return globalThis as unknown as FocusTrapHost
}

function is_focusable_candidate(value: unknown): value is FocusableElement {
  return (
    typeof value === 'object' &&
    value !== null &&
    typeof (value as FocusableElement).focus === 'function'
  )
}

function read_attr(el: FocusableElement, name: string): string | null {
  return el.getAttribute ? el.getAttribute(name) : null
}

function is_disabled(el: FocusableElement): boolean {
  if (el.disabled === true || read_attr(el, 'aria-disabled') === 'true') {
    return true
  }
  return Boolean(el.closest?.('fieldset[disabled], [inert]'))
}

function has_negative_tab_index(el: FocusableElement): boolean {
  if (typeof el.tabIndex === 'number' && el.tabIndex < 0) return true
  const raw = read_attr(el, 'tabindex')

  return raw !== null && Number(raw) < 0
}

function is_style_hidden(style: FocusStyleLike | undefined): boolean {
  if (!style) return false
  return (
    style.display === 'none' ||
    style.visibility === 'hidden' ||
    style.visibility === 'collapse'
  )
}

function has_zero_client_rects(el: FocusableElement): boolean {
  const rects = el.getClientRects?.()

  return rects !== undefined && rects.length === 0
}

function is_hidden_by_css(
  el: FocusableElement,
  host: FocusTrapHost,
): boolean {
  const computed = host.getComputedStyle?.(el)

  if (is_style_hidden(computed ?? el.style)) return true
  return has_zero_client_rects(el)
}

function is_hidden_attribute(el: FocusableElement): boolean {
  if (el.hidden === true || read_attr(el, 'hidden') !== null) return true
  return Boolean(el.closest?.('[hidden]'))
}

function is_visible_focusable(
  el: FocusableElement,
  host: FocusTrapHost,
): boolean {
  if (is_disabled(el) || has_negative_tab_index(el)) return false
  if (is_hidden_attribute(el)) return false
  return !is_hidden_by_css(el, host)
}

/**
 * Finds visible, enabled, tab-focusable elements inside `container` in DOM
 * order.
 *
 * @param container Root element to search within.
 * @param host Optional host override for testing or custom runtimes.
 *
 * @returns Array of visible, enabled focusable elements.
 */
export function getFocusable<T extends FocusableElement = FocusableElement>(
  container: FocusContainer,
  host: FocusTrapHost = default_host(),
): T[] {
  const result: T[] = []

  for (const node of container.querySelectorAll(FOCUSABLE_SELECTOR)) {
    if (is_focusable_candidate(node) && is_visible_focusable(node, host)) {
      result.push(node as T)
    }
  }
  return result
}

function is_outside_or_self(
  container: FocusContainer,
  active: unknown,
): boolean {
  if (active === null || active === undefined || active === container) {
    return true
  }
  return container.contains ? !container.contains(active) : false
}

function resolve_trap_target(
  items: readonly FocusableElement[],
  container: FocusContainer,
  active: unknown,
  shiftKey: boolean,
): FocusableElement | undefined {
  const [boundary, target] = shiftKey
    ? [items[0], items.at(-1)]
    : [items.at(-1), items[0]]

  if (active === boundary) return target
  return is_outside_or_self(container, active) ? target : undefined
}

function trap_into_items(
  items: readonly FocusableElement[],
  container: FocusContainer,
  event: FocusKeyEvent,
  host: FocusTrapHost,
): void {
  const target = resolve_trap_target(
    items,
    container,
    host.document?.activeElement,
    Boolean(event.shiftKey),
  )

  if (!target) return
  event.preventDefault()
  target.focus()
}

/**
 * Traps `Tab` and `Shift+Tab` keyboard focus within `container`, wrapping
 * cleanly from the last focusable item to the first and vice versa.
 *
 * @param container Dialog or overlay element that bounds focus.
 * @param event Keydown event to inspect and intercept when wrapping.
 * @param host Optional host override for testing or custom runtimes.
 */
export function trapFocus(
  container: FocusContainer,
  event: FocusKeyEvent,
  host: FocusTrapHost = default_host(),
): void {
  if (event.key !== 'Tab') return
  const items = getFocusable(container, host)

  if (items.length === 0) {
    event.preventDefault()
    return
  }
  trap_into_items(items, container, event, host)
}

function read_active_focusable(
  host: FocusTrapHost,
): FocusableElement | null {
  const active = host.document?.activeElement

  return is_focusable_candidate(active) ? active : null
}

/**
 * Creates a focus restorer that captures `document.activeElement`
 * immediately (and on subsequent `capture()` calls) and restores focus
 * safely on `restore()` as long as the element remains connected.
 *
 * @param host Optional host override for testing or custom runtimes.
 *
 * @returns Focus restorer with `capture()` and `restore()`.
 */
export function createFocusRestorer(
  host: FocusTrapHost = default_host(),
): FocusRestorer {
  let saved: FocusableElement | null = read_active_focusable(host)

  function capture(target?: FocusableElement | null): void {
    saved = target === undefined ? read_active_focusable(host) : target
  }

  function restore(): boolean {
    const target = saved

    saved = null
    if (!target || target.isConnected === false) return false
    target.focus()
    return true
  }

  return { capture, restore }
}

function release_body_scroll(body: FocusBodyElement): void {
  const state = scrollLocks.get(body)

  if (!state) return
  state.count -= 1
  if (state.count > 0) return
  scrollLocks.delete(body)
  body.style.overflow = state.previousOverflow
}

/**
 * Applies a ref-counted scroll lock (`overflow: hidden`) on `document.body`
 * so stacked dialogs and drawers never clobber one another's overflow
 * state.
 *
 * @param host Optional host override for testing or custom runtimes.
 *
 * @returns Idempotent cleanup callback that releases this lock.
 */
export function lockBodyScroll(
  host: FocusTrapHost = default_host(),
): () => void {
  const body = host.document?.body

  if (!body) return () => {}
  const existing = scrollLocks.get(body)

  if (existing) {
    existing.count += 1
  } else {
    scrollLocks.set(body, {
      count: 1,
      previousOverflow: body.style.overflow,
    })
    body.style.overflow = 'hidden'
  }

  let released = false

  return () => {
    if (released) return
    released = true
    release_body_scroll(body)
  }
}

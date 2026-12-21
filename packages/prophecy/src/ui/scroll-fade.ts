/**
 * Horizontal edge-fade state for a scrollable container.
 */
export type ScrollFadeState = 'none' | 'left' | 'right' | 'both'

/**
 * Configuration options for {@link scrollFade}.
 */
export interface ScrollFadeOptions {
  /**
   * Fade mask width in pixels (sets `--p-scroll-fade`). Defaults to the CSS
   * `--p-scroll-fade` custom property (`28px`).
   */
  readonly size?: number
}

/**
 * Minimal scrollable DOM element surface satisfied by browser `HTMLElement`
 * instances and test mocks alike.
 */
export interface ScrollFadeElement {
  readonly scrollLeft: number
  readonly clientWidth: number
  readonly scrollWidth: number
  readonly firstElementChild?: unknown
  readonly dataset: Record<string, string | undefined>
  readonly style: {
    setProperty(name: string, value: string | null): void
    removeProperty(name: string): string
  }
  addEventListener(
    type: string,
    listener: () => void,
    options?: { readonly passive?: boolean },
  ): void
  removeEventListener(type: string, listener: () => void): void
}

interface _ResizeObserverLike {
  observe(target: unknown): void
  unobserve?(target: unknown): void
  disconnect(): void
}

interface _MutationObserverLike {
  observe(target: unknown, options?: { readonly childList?: boolean }): void
  disconnect(): void
}

/**
 * Minimal host surface for observer globals so callers and unit tests work
 * cleanly without DOM lib globals.
 */
export interface ScrollFadeHost {
  readonly ResizeObserver?: new (
    callback: () => void,
  ) => _ResizeObserverLike
  readonly MutationObserver?: new (
    callback: () => void,
  ) => _MutationObserverLike
}

interface _ResizeTracker {
  syncChild(): void
  disconnect(): void
}

const FADE_STATES: readonly ScrollFadeState[] = [
  'none',
  'left',
  'right',
  'both',
]

function default_host(): ScrollFadeHost {
  return globalThis as unknown as ScrollFadeHost
}

function has_horizontal_overflow(
  clientWidth: number,
  scrollWidth: number,
): boolean {
  return clientWidth > 0 && scrollWidth - clientWidth > 1
}

function resolve_fade_size(
  options: number | ScrollFadeOptions | undefined,
): number | undefined {
  const raw = typeof options === 'number' ? options : options?.size

  if (typeof raw !== 'number' || !Number.isFinite(raw)) return undefined
  return Math.max(0, raw)
}

function replace_observed_child(
  observer: _ResizeObserverLike,
  prev: unknown,
  next: unknown,
): void {
  if (prev) observer.unobserve?.(prev)
  if (next) observer.observe(next)
}

function create_resize_tracker(
  node: ScrollFadeElement,
  onResize: () => void,
  host: ScrollFadeHost,
): _ResizeTracker {
  const Observer = host.ResizeObserver

  if (typeof Observer !== 'function') {
    return {
      syncChild: () => {},
      disconnect: () => {},
    }
  }

  const observer = new Observer(onResize)
  let observedChild: unknown = node.firstElementChild ?? null

  observer.observe(node)
  if (observedChild) observer.observe(observedChild)

  function sync_child(): void {
    const next = node.firstElementChild ?? null

    if (next === observedChild) return
    replace_observed_child(observer, observedChild, next)
    observedChild = next
  }

  return {
    syncChild: sync_child,
    disconnect: () => {
      observer.disconnect()
    },
  }
}

function observe_child_mutations(
  node: ScrollFadeElement,
  onMutate: () => void,
  host: ScrollFadeHost,
): () => void {
  const Observer = host.MutationObserver

  if (typeof Observer !== 'function') return () => {}
  const observer = new Observer(onMutate)

  observer.observe(node, { childList: true })
  return () => {
    observer.disconnect()
  }
}

/**
 * Computes which horizontal edges of a scrollable container currently
 * overflow, using a 1 px subpixel tolerance to avoid phantom fades.
 *
 * @param scrollLeft Current horizontal scroll offset in pixels.
 * @param clientWidth Visible viewport width of the container in pixels.
 * @param scrollWidth Total scrollable content width in pixels.
 *
 * @returns `'none'`, `'left'`, `'right'`, or `'both'`.
 */
export function computeScrollFade(
  scrollLeft: number,
  clientWidth: number,
  scrollWidth: number,
): ScrollFadeState {
  if (!has_horizontal_overflow(clientWidth, scrollWidth)) return 'none'
  const left = Number(scrollLeft > 1)
  const right = Number(scrollLeft + clientWidth < scrollWidth - 1) * 2

  return FADE_STATES[left + right] ?? 'none'
}

/**
 * Svelte 5 attachment that hides native scrollbars via `data-scroll-fade`
 * and updates `'none' | 'left' | 'right' | 'both'` reactively on mount,
 * passive `scroll`, container or child resize, and child list mutations.
 *
 * @param options Optional fade width in pixels or `{ size }` options
 *   object.
 * @param host Optional host override for testing or custom runtimes.
 *
 * @returns Attachment callback returning a cleanup function.
 */
export function scrollFade(
  options?: number | ScrollFadeOptions,
  host: ScrollFadeHost = default_host(),
): (node: ScrollFadeElement) => () => void {
  const size = resolve_fade_size(options)

  return (node: ScrollFadeElement): (() => void) => {
    if (size !== undefined) {
      node.style.setProperty('--p-scroll-fade', `${size}px`)
    }

    const sync = (): void => {
      node.dataset.scrollFade = computeScrollFade(
        node.scrollLeft,
        node.clientWidth,
        node.scrollWidth,
      )
    }

    sync()
    node.addEventListener('scroll', sync, { passive: true })
    const resize = create_resize_tracker(node, sync, host)
    const disconnectMutations = observe_child_mutations(
      node,
      () => {
        resize.syncChild()
        sync()
      },
      host,
    )

    return () => {
      node.removeEventListener('scroll', sync)
      resize.disconnect()
      disconnectMutations()
      delete node.dataset.scrollFade
      if (size !== undefined) node.style.removeProperty('--p-scroll-fade')
    }
  }
}

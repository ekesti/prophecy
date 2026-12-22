import type { Attachment } from 'svelte/attachments'
import { prefersReducedMotion } from 'svelte/motion'

import type { TocItem } from '../markdown'

/**
 * Media query below which Prophecy replaces the top header and inline TOC
 * with the floating mobile rail.
 */
export const MOBILE_RAIL_QUERY = '(width < 40rem)'

/**
 * Flattened table-of-contents entry used by scroll-spy and panel lists.
 */
export interface FlatTocEntry {
  readonly id: string
  readonly text: string
  readonly depth: number
}

/**
 * Minimal window-like host surface for scroll tracking, satisfied by
 * browser `window` and unit-test mocks alike.
 */
export interface ScrollActivityHost {
  readonly scrollY: number
  scrollTo(options: {
    readonly top: number
    readonly behavior: 'auto' | 'instant' | 'smooth'
  }): void
  addEventListener(
    type: string,
    listener: () => void,
    options?: { readonly passive?: boolean },
  ): void
  removeEventListener(type: string, listener: () => void): void
}

/**
 * Options for {@link observeScrollActivity}.
 */
export interface ScrollActivityOptions {
  readonly idleDelay?: number
  readonly host?: ScrollActivityHost
  readonly onActivity?: (scrolling: boolean) => void
  readonly onScroll?: (scrollY: number) => void
}

interface _RectLike {
  readonly top: number
}

interface _HeadingElementLike {
  readonly id: string
  getBoundingClientRect(): _RectLike
  scrollIntoView?(options?: {
    readonly behavior?: 'auto' | 'instant' | 'smooth'
    readonly block?: 'start' | 'center' | 'end' | 'nearest'
  }): void
}

interface _ObserverLike {
  observe(target: unknown): void
  disconnect(): void
}

interface _HeadingHost {
  readonly window?: {
    readonly innerHeight: number
    readonly scrollY: number
    readonly history?: {
      pushState(data: unknown, unused: string, url?: string): void
    }
    getComputedStyle(target: _HeadingElementLike): {
      readonly scrollMarginTop: string
    }
  }
  readonly document?: {
    readonly documentElement: { readonly scrollHeight: number }
    getElementById(id: string): _HeadingElementLike | null
    addEventListener(type: string, listener: () => void): void
    removeEventListener(type: string, listener: () => void): void
  }
  readonly IntersectionObserver?: new (
    callback: () => void,
    options?: {
      readonly rootMargin?: string
      readonly threshold?: readonly number[]
    },
  ) => _ObserverLike
}

function is_scroll_host(value: unknown): value is ScrollActivityHost {
  return (
    typeof value === 'object' &&
    value !== null &&
    typeof (value as { readonly scrollTo?: unknown }).scrollTo ===
      'function'
  )
}

function default_scroll_host(): ScrollActivityHost | undefined {
  const host = globalThis as unknown as {
    readonly window?: ScrollActivityHost
  }

  return host.window
}

function default_heading_host(): _HeadingHost {
  return globalThis as unknown as _HeadingHost
}

/**
 * Flattens a nested TOC tree into reading order.
 */
export function flattenToc(items: readonly TocItem[]): FlatTocEntry[] {
  const out: FlatTocEntry[] = []

  for (const item of items) {
    out.push({ id: item.id, text: item.text, depth: item.depth })
    if (item.children?.length) out.push(...flattenToc(item.children))
  }

  return out
}

/**
 * Scrolls the document smoothly to the top while respecting reduced motion.
 */
export function scrollToTop(host?: ScrollActivityHost): void {
  const target = is_scroll_host(host) ? host : default_scroll_host()

  if (!target) return
  target.scrollTo({
    top: 0,
    behavior: prefersReducedMotion.current ? 'instant' : 'smooth',
  })
}

/**
 * Minimal mouse-click event surface checked by {@link isModifiedClick}.
 */
export interface ClickEventLike {
  readonly button?: number
  readonly metaKey?: boolean
  readonly ctrlKey?: boolean
  readonly shiftKey?: boolean
  readonly altKey?: boolean
}

/**
 * Returns `true` when a click uses a non-primary button or modifier key
 * (Cmd/Ctrl/Shift/Alt), preserving native browser link behavior.
 */
export function isModifiedClick(event: ClickEventLike): boolean {
  if (event.button !== undefined && event.button !== 0) return true
  return [event.metaKey, event.ctrlKey, event.shiftKey, event.altKey].some(
    Boolean,
  )
}

function scroll_behavior(): 'instant' | 'smooth' {
  return prefersReducedMotion.current ? 'instant' : 'smooth'
}

function push_heading_hash(host: _HeadingHost, id: string): void {
  const history = host.window?.history

  if (!history) return
  history.pushState(null, '', `#${encodeURIComponent(id)}`)
}

/**
 * Smoothly scrolls to a heading by ID (honoring `scroll-margin-top` and
 * `prefers-reduced-motion`) and updates the URL hash without triggering an
 * instant jump. Returns `true` when the heading element exists.
 */
export function scrollToHeading(
  id: string,
  host: _HeadingHost = default_heading_host(),
): boolean {
  const target = host.document?.getElementById(id)

  if (!target?.scrollIntoView) return false
  target.scrollIntoView({
    behavior: scroll_behavior(),
    block: 'start',
  })
  push_heading_hash(host, id)
  return true
}

/**
 * Attaches a scroll-activity tracker to a host window and returns its
 * teardown callback.
 */
export function trackScrollActivity(
  options: ScrollActivityOptions,
): () => void {
  const host = options.host ?? default_scroll_host()

  if (!host) return () => {}
  let scrolling = false
  let idleTimer: ReturnType<typeof setTimeout> | undefined
  const idleDelay = options.idleDelay ?? 1050

  const settle = (): void => {
    idleTimer = undefined
    if (!scrolling) return
    scrolling = false
    options.onActivity?.(false)
  }

  const on_scroll = (): void => {
    options.onScroll?.(host.scrollY)
    if (!scrolling) {
      scrolling = true
      options.onActivity?.(true)
    }
    clearTimeout(idleTimer)
    idleTimer = setTimeout(settle, idleDelay)
  }

  const on_resize = (): void => {
    options.onScroll?.(host.scrollY)
  }

  host.addEventListener('scroll', on_scroll, { passive: true })
  host.addEventListener('resize', on_resize, { passive: true })
  on_resize()

  return () => {
    clearTimeout(idleTimer)
    host.removeEventListener('scroll', on_scroll)
    host.removeEventListener('resize', on_resize)
    if (scrolling) options.onActivity?.(false)
  }
}

/**
 * Svelte 5 attachment observing window scroll activity without hijacking
 * native scrolling. Fires `onActivity(true)` on scroll and settles back to
 * `false` after `idleDelay` ms of inactivity.
 */
export function observeScrollActivity(
  options: ScrollActivityOptions,
): Attachment {
  return () => trackScrollActivity(options)
}

function resolve_scroll_boundary(
  win: NonNullable<_HeadingHost['window']>,
  first: _HeadingElementLike,
): number {
  const margin = parseFloat(win.getComputedStyle(first).scrollMarginTop)

  return Number.isFinite(margin) ? margin + 4 : 24
}

function find_active_heading(
  win: NonNullable<_HeadingHost['window']>,
  doc: NonNullable<_HeadingHost['document']>,
  targets: readonly _HeadingElementLike[],
  boundary: number,
): _HeadingElementLike {
  const bottom = doc.documentElement.scrollHeight - win.innerHeight
  const atBottom = bottom > 0 && win.scrollY >= bottom - 1

  if (atBottom) return targets.at(-1) ?? (targets[0] as _HeadingElementLike)
  return (
    targets.findLast((el) => el.getBoundingClientRect().top <= boundary) ??
    (targets[0] as _HeadingElementLike)
  )
}

function collect_heading_targets(
  doc: NonNullable<_HeadingHost['document']>,
  entries: readonly FlatTocEntry[],
): _HeadingElementLike[] {
  return entries
    .map((entry) => doc.getElementById(entry.id))
    .filter((el): el is _HeadingElementLike => el !== null)
}

interface _ResolvedHeadingEnv {
  readonly win: NonNullable<_HeadingHost['window']>
  readonly doc: NonNullable<_HeadingHost['document']>
  readonly Observer: NonNullable<_HeadingHost['IntersectionObserver']>
}

function resolve_heading_env(): _ResolvedHeadingEnv | undefined {
  const host = default_heading_host()

  if (!host.window || !host.document || !host.IntersectionObserver) {
    return undefined
  }
  return {
    win: host.window,
    doc: host.document,
    Observer: host.IntersectionObserver,
  }
}

/**
 * Observes heading elements for a flat TOC list and invokes `onActive` with
 * the active heading ID as the reader scrolls.
 */
export function observeActiveHeading(
  entries: readonly FlatTocEntry[],
  onActive: (id: string) => void,
): () => void {
  const env = resolve_heading_env()

  if (!env) return () => {}
  const targets = collect_heading_targets(env.doc, entries)
  const [first] = targets

  if (!first) return () => {}
  const boundary = resolve_scroll_boundary(env.win, first)
  const sync = (): void => {
    onActive(find_active_heading(env.win, env.doc, targets, boundary).id)
  }
  const observer = new env.Observer(sync, {
    rootMargin: `-${boundary}px 0px 0px`,
    threshold: [0, 1],
  })

  for (const target of targets) observer.observe(target)
  sync()
  env.doc.addEventListener('scrollend', sync)

  return () => {
    observer.disconnect()
    env.doc.removeEventListener('scrollend', sync)
  }
}

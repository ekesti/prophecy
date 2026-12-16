import type { DocsNavNode } from '#src/docs/nav.ts'
import type { SearchRange } from '#src/docs/search-client.ts'
import type { Icon } from '#src/spec/schema.ts'

export type ThemeScheme = 'auto' | 'light' | 'dark'
export type ResolvedTheme = 'light' | 'dark'

export interface DocsThemeConfig {
  readonly accent?: string
  readonly scheme: ThemeScheme
}

export interface DocsRepoConfig {
  readonly url: string
  readonly branch: string
  readonly dir: string
}

export interface DocsLocaleLink {
  readonly locale: string
  readonly href: string
}

export interface SnippetSegment {
  readonly text: string
  readonly mark: boolean
}

export const THEME_STORAGE_KEY = 'prophecy-theme'

const SAFE_CSS_COLOR = /^[#a-zA-Z0-9(),.%/\s+-]{1,80}$/
const EDITABLE_TAGS = new Set(['INPUT', 'TEXTAREA', 'SELECT'])

interface EditableLike {
  readonly tagName?: string
  readonly isContentEditable?: boolean
}

interface StorageLike {
  getItem(key: string): string | null
  setItem(key: string, value: string): void
}

interface MediaQueryLike {
  readonly matches: boolean
}

interface BrowserHost {
  readonly document?: {
    readonly documentElement: {
      readonly dataset: Record<string, string | undefined>
    }
  }
  readonly localStorage?: StorageLike
  matchMedia?(query: string): MediaQueryLike
}

function browserHost(): BrowserHost {
  return globalThis as unknown as BrowserHost
}

/**
 * Checks whether an active node or any descendant matches `currentSlug`.
 */
export function treeContainsSlug(
  node: DocsNavNode,
  currentSlug: string,
): boolean {
  if (node.slug === currentSlug) return true
  return node.children.some((child) => treeContainsSlug(child, currentSlug))
}

/**
 * Returns true if the event target is an input, textarea, select, or
 * contenteditable element where `/` should type text instead of opening
 * search.
 */
export function isEditableTarget(target: unknown): boolean {
  if (!target || typeof target !== 'object') return false
  const el = target as EditableLike

  if (typeof el.tagName === 'string' && EDITABLE_TAGS.has(el.tagName)) {
    return true
  }
  return el.isContentEditable === true
}

function pushSlice(
  segments: SnippetSegment[],
  text: string,
  from: number,
  to: number,
  mark: boolean,
): void {
  if (to > from) segments.push({ text: text.slice(from, to), mark })
}

/**
 * Slices a plain-text search snippet into alternating plain and `<mark>`
 * segments without HTML string concatenation.
 */
export function sliceSnippetSegments(
  text: string,
  ranges: readonly SearchRange[],
): readonly SnippetSegment[] {
  if (!text) return []
  if (ranges.length === 0) return [{ text, mark: false }]

  const segments: SnippetSegment[] = []
  let cursor = 0

  for (const { start, end } of ranges) {
    const safeStart = Math.max(cursor, Math.min(start, text.length))
    const safeEnd = Math.max(safeStart, Math.min(end, text.length))

    pushSlice(segments, text, cursor, safeStart, false)
    pushSlice(segments, text, safeStart, safeEnd, true)
    cursor = safeEnd
  }

  pushSlice(segments, text, cursor, text.length, false)
  return segments
}

/**
 * Formats a locale tag into a localized native display name (e.g. `ja` ->
 * `日本語`), falling back to the uppercase tag.
 */
export function localeDisplayName(tag: string): string {
  try {
    const formatter = new Intl.DisplayNames([tag], { type: 'language' })

    return formatter.of(tag) ?? tag.toUpperCase()
  } catch {
    return tag.toUpperCase()
  }
}

/**
 * Validates a CSS color token for `--p-user-accent` injection safety.
 */
export function sanitizeAccentColor(
  value: string | undefined,
): string | undefined {
  if (!value) return undefined
  const trimmed = value.trim()

  return SAFE_CSS_COLOR.test(trimmed) ? trimmed : undefined
}

/**
 * Builds the inline pre-paint anti-FOUC `<script>` tag for `<svelte:head>`.
 */
export function buildThemeInitHead(
  theme: DocsThemeConfig | undefined,
): string {
  const scheme = theme?.scheme ?? 'auto'
  const accent = sanitizeAccentColor(theme?.accent)
  const key = JSON.stringify(THEME_STORAGE_KEY)
  const mode = JSON.stringify(scheme)
  const script =
    `<script>(function(){try{var s=${mode};` +
    `var r=s==='auto'?localStorage.getItem(${key}):s;` +
    `var t=r==='light'||r==='dark'?r:(matchMedia('(prefers-color-scheme:dark)').matches?'dark':'light');` +
    `document.documentElement.dataset.theme=t;` +
    `}catch(e){}})();</script>`
  const style = accent
    ? `<style>:root{--p-user-accent:${accent};}</style>`
    : ''

  return `${script}${style}`
}

function prefersDark(host: BrowserHost): boolean {
  return host.matchMedia?.('(prefers-color-scheme: dark)').matches === true
}

/**
 * Reads the currently active color scheme on the document root.
 */
export function readCurrentTheme(): ResolvedTheme {
  const host = browserHost()
  const attr = host.document?.documentElement.dataset.theme

  if (attr === 'dark' || attr === 'light') return attr
  return prefersDark(host) ? 'dark' : 'light'
}

/**
 * Applies and persists the user's chosen color scheme.
 */
export function applyThemeChoice(next: ResolvedTheme): void {
  const host = browserHost()

  if (!host.document) return
  host.document.documentElement.dataset.theme = next
  try {
    host.localStorage?.setItem(THEME_STORAGE_KEY, next)
  } catch {
    // Ignore storage errors in private browsing modes.
  }
}

/**
 * Resolves light/dark image sources from a Prophecy `Icon` spec value.
 */
export function resolveLogoSources(
  icon: Icon | undefined,
): { readonly light: string; readonly dark?: string } | undefined {
  if (!icon) return undefined
  if (typeof icon === 'string') return { light: icon }
  if ('light' in icon) return { light: icon.light, dark: icon.dark }
  return { light: icon.svg }
}

/**
 * Returns true if an `href` points to an external HTTP(S) destination.
 */
export function isExternalHref(href: string): boolean {
  return /^https?:\/\//i.test(href)
}

interface ScrollRevealNode {
  readonly dataset: Record<string, string | undefined>
  addEventListener(
    type: string,
    listener: () => void,
    options?: { readonly passive?: boolean },
  ): void
  removeEventListener(type: string, listener: () => void): void
}

/**
 * Svelte action that sets `data-scrolling="true"` while an element is
 * actively scrolling, then clears it after a short idle delay so rail
 * scrollbars stay hidden until needed.
 */
export function scrollReveal(
  node: ScrollRevealNode,
  idleMs = 900,
): { destroy(): void } {
  let timer: ReturnType<typeof setTimeout> | undefined

  const onScroll = (): void => {
    node.dataset.scrolling = 'true'
    clearTimeout(timer)
    timer = setTimeout(() => {
      delete node.dataset.scrolling
    }, idleMs)
  }

  node.addEventListener('scroll', onScroll, { passive: true })

  return {
    destroy(): void {
      clearTimeout(timer)
      node.removeEventListener('scroll', onScroll)
    },
  }
}

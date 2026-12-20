import type { Component } from 'svelte'

import { forgeLabel } from '#src/docs/forge.ts'
import type { DocsNavNode } from '#src/docs/nav.ts'
import type { SearchRange } from '#src/docs/search-client.ts'
import type { ProphecySlotName, ProphecySlots } from '#src/plugin.ts'
import type { HeadTag, Icon } from '#src/spec/schema.ts'

export type ThemeScheme = 'auto' | 'light' | 'dark'
export type ResolvedTheme = 'light' | 'dark'
export type DocsBannerTone = 'info' | 'accent' | 'warning'

export interface DocsThemeFonts {
  readonly display?: string
  readonly sans?: string
  readonly mono?: string
}

export interface DocsThemeConfig {
  readonly accent?: string
  readonly accent_dark?: string
  readonly scheme: ThemeScheme
  readonly grain?: boolean
  readonly fonts?: DocsThemeFonts
}

export interface DocsBannerConfig {
  readonly id: string
  readonly text: string
  readonly href?: string
  readonly tone: DocsBannerTone
  readonly dismissible: boolean
}

export interface DocsSocialLink {
  readonly label: string
  readonly href: string
  readonly icon?: string
}

export interface DocsRepoConfig {
  readonly url: string
  readonly branch: string
  readonly dir: string
}

export interface DocsFooterLink {
  readonly label: string
  readonly href: string
}

export interface DocsFooterGroup {
  readonly title: string
  readonly links: readonly DocsFooterLink[]
}

export interface DocsFooterConfig {
  readonly note?: string
  readonly groups: readonly DocsFooterGroup[]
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
export const BANNER_STORAGE_PREFIX = 'prophecy-banner:'

const SAFE_CSS_COLOR = /^[#a-zA-Z0-9(),.%/\s+-]{1,80}$/
const SAFE_CSS_FONT = /^['"a-zA-Z0-9,\s._-]{1,160}$/
const SAFE_ATTR_NAME = /^[a-zA-Z][a-zA-Z0-9:-]*$/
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
 * Validates a CSS `font-family` stack for `--p-user-font-*` injection
 * safety.
 */
export function sanitizeFontFamily(
  value: string | undefined,
): string | undefined {
  if (!value) return undefined
  const trimmed = value.trim()

  return SAFE_CSS_FONT.test(trimmed) ? trimmed : undefined
}

function collectFontOverrides(
  fonts: DocsThemeFonts | undefined,
): readonly (readonly [string, string | undefined])[] {
  if (!fonts) return []
  return [
    ['--p-user-font-display', sanitizeFontFamily(fonts.display)],
    ['--p-user-font-sans', sanitizeFontFamily(fonts.sans)],
    ['--p-user-font-mono', sanitizeFontFamily(fonts.mono)],
  ]
}

function collectThemeOverrides(
  theme: DocsThemeConfig | undefined,
): string[] {
  if (!theme) return []
  const entries: readonly (readonly [string, string | undefined])[] = [
    ['--p-user-accent', sanitizeAccentColor(theme.accent)],
    ['--p-user-accent-dark', sanitizeAccentColor(theme.accent_dark)],
    ...collectFontOverrides(theme.fonts),
  ]

  return entries
    .filter((entry): entry is readonly [string, string] =>
      Boolean(entry[1]),
    )
    .map(([name, value]) => `${name}:${value};`)
}

function buildThemeStyleTag(theme: DocsThemeConfig | undefined): string {
  const decls = collectThemeOverrides(theme)

  return decls.length > 0 ? `<style>:root{${decls.join('')}}</style>` : ''
}

function buildGrainInit(theme: DocsThemeConfig | undefined): string {
  return theme?.grain === false
    ? `document.documentElement.dataset.grain='off';`
    : ''
}

function buildBannerInit(bannerId: string | undefined): string {
  if (!bannerId) return ''
  const key = JSON.stringify(`${BANNER_STORAGE_PREFIX}${bannerId}`)
  const id = JSON.stringify(bannerId)

  return `if(localStorage.getItem(${key})==='1')document.documentElement.dataset.bannerDismissed=${id};`
}

/**
 * Builds the inline pre-paint anti-FOUC `<script>` tag for `<svelte:head>`.
 */
export function buildThemeInitHead(
  theme: DocsThemeConfig | undefined,
  bannerId?: string,
): string {
  const scheme = theme?.scheme ?? 'auto'
  const key = JSON.stringify(THEME_STORAGE_KEY)
  const mode = JSON.stringify(scheme)
  const script =
    `<script>(function(){try{var s=${mode};` +
    `var r=s==='auto'?localStorage.getItem(${key}):s;` +
    `var t=r==='light'||r==='dark'?r:(matchMedia('(prefers-color-scheme:dark)').matches?'dark':'light');` +
    `document.documentElement.dataset.theme=t;${buildGrainInit(theme)}${buildBannerInit(bannerId)}` +
    `}catch(e){}})();</script>`

  return `${script}${buildThemeStyleTag(theme)}`
}

const ATTR_ESCAPE: Readonly<Record<string, string>> = {
  '&': '&amp;',
  '"': '&quot;',
  '<': '&lt;',
  '>': '&gt;',
}

function escapeAttr(value: string): string {
  return value.replace(/[&"<>]/g, (ch) => ATTR_ESCAPE[ch] ?? ch)
}

function isSafeAttrName(name: string): boolean {
  return SAFE_ATTR_NAME.test(name) && !/^on/i.test(name)
}

function serializeAttr(name: string, value: string | boolean): string {
  if (!isSafeAttrName(name) || value === false) return ''
  if (value === true) return ` ${name}`
  return ` ${name}="${escapeAttr(value)}"`
}

/**
 * Escapes a URL string for safe embedding inside CSS `url("...")`.
 */
export function escapeCssUrl(value: string): string {
  return value.replace(/[\r\n]/g, '').replace(/[\\")]/g, (ch) => `\\${ch}`)
}

/**
 * Resolves a named layout slot component from a `ProphecySlots` map.
 */
export function resolveSlotComponent(
  slots: ProphecySlots | undefined,
  name: ProphecySlotName,
): Component | undefined {
  const entry = slots?.[name]

  return typeof entry === 'function' ? (entry as Component) : undefined
}

/**
 * Serializes a `[[head]]` `<script>` tag safely for `{@html ...}` inside
 * `<svelte:head>`.
 */
export function serializeHeadScript(item: HeadTag): string {
  const attrs = Object.entries(item.attrs)
    .map(([name, value]) => serializeAttr(name, value))
    .join('')
  const body = (item.content ?? '')
    .replace(/<\/script/gi, '<\\/script')
    .replace(/<!--/g, '<\\!--')
  const close = `</scr${'ipt>'}`

  return `<script${attrs}>${body}${close}`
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

/**
 * Anchor attributes for a link: external links open in a new tab.
 */
export function linkAttrs(href: string): {
  readonly href: string
  readonly target?: '_blank'
  readonly rel?: string
} {
  return isExternalHref(href)
    ? { href, target: '_blank', rel: 'noopener noreferrer' }
    : { href }
}

/**
 * Names a repository for people: "GitHub: owner/name", "GitLab:
 * group/name", "Codeberg: owner/name", "Bitbucket: owner/name", or the host
 * and path for other forges, or `fallback` when the URL does not parse.
 */
export function repoLabel(url: string, fallback: string): string {
  try {
    const parsed = new URL(url)

    return parsed.hostname ? forgeLabel(url) || fallback : fallback
  } catch {
    return fallback
  }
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

function fitWithMore(
  itemWidths: readonly number[],
  budget: number,
  gap: number,
): number {
  let used = 0
  let kept = 0

  for (const width of itemWidths) {
    const next = used + width + gap

    if (next > budget) break
    used = next
    kept += 1
  }
  return kept
}

/**
 * Computes how many leading header nav links fit inline before moving the
 * remainder into an overflow dropdown. Reserves `buffer` pixels early so
 * links never crowd or overlap adjacent header controls.
 */
export function computeVisibleNavCount(
  availableWidth: number,
  itemWidths: readonly number[],
  moreWidth: number,
  gap = 4,
  buffer = 28,
): number {
  const count = itemWidths.length

  if (count === 0) return 0
  const budget = availableWidth - buffer
  const total =
    itemWidths.reduce((sum, width) => sum + width, 0) + gap * (count - 1)

  if (total <= budget) return count
  return fitWithMore(itemWidths, budget - moreWidth, gap)
}

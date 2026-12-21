import type { Component } from 'svelte'

import { forgeLabel } from '#src/docs/forge'
import type { DocsNavNode } from '#src/docs/nav'
import type { SearchRange } from '#src/docs/search-client'
import type { ProphecySlotName, ProphecySlots } from '#src/plugin'
import type { HeadTag, Icon } from '#src/spec/schema'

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

interface _EditableLike {
  readonly tagName?: string
  readonly isContentEditable?: boolean
}

interface _StorageLike {
  getItem(key: string): string | null
  setItem(key: string, value: string): void
}

interface _MediaQueryLike {
  readonly matches: boolean
}

interface _BrowserHost {
  readonly document?: {
    readonly documentElement: {
      readonly dataset: Record<string, string | undefined>
    }
  }
  readonly localStorage?: _StorageLike
  matchMedia?(query: string): _MediaQueryLike
}

function browser_host(): _BrowserHost {
  return globalThis as unknown as _BrowserHost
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
  const el = target as _EditableLike

  if (typeof el.tagName === 'string' && EDITABLE_TAGS.has(el.tagName)) {
    return true
  }
  return el.isContentEditable === true
}

function push_slice(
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

    push_slice(segments, text, cursor, safeStart, false)
    push_slice(segments, text, safeStart, safeEnd, true)
    cursor = safeEnd
  }

  push_slice(segments, text, cursor, text.length, false)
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

function collect_font_overrides(
  fonts: DocsThemeFonts | undefined,
): readonly (readonly [string, string | undefined])[] {
  if (!fonts) return []
  return [
    ['--p-user-font-display', sanitizeFontFamily(fonts.display)],
    ['--p-user-font-sans', sanitizeFontFamily(fonts.sans)],
    ['--p-user-font-mono', sanitizeFontFamily(fonts.mono)],
  ]
}

function collect_theme_overrides(
  theme: DocsThemeConfig | undefined,
): string[] {
  if (!theme) return []
  const entries: readonly (readonly [string, string | undefined])[] = [
    ['--p-user-accent', sanitizeAccentColor(theme.accent)],
    ['--p-user-accent-dark', sanitizeAccentColor(theme.accent_dark)],
    ...collect_font_overrides(theme.fonts),
  ]

  return entries
    .filter((entry): entry is readonly [string, string] =>
      Boolean(entry[1]),
    )
    .map(([name, value]) => `${name}:${value};`)
}

function build_theme_style_tag(theme: DocsThemeConfig | undefined): string {
  const decls = collect_theme_overrides(theme)

  return decls.length > 0 ? `<style>:root{${decls.join('')}}</style>` : ''
}

function build_grain_init(theme: DocsThemeConfig | undefined): string {
  return theme?.grain === false
    ? `document.documentElement.dataset.grain='off';`
    : ''
}

function build_banner_init(bannerId: string | undefined): string {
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
    `document.documentElement.dataset.theme=t;${build_grain_init(theme)}${build_banner_init(bannerId)}` +
    `}catch(e){}})();</script>`

  return `${script}${build_theme_style_tag(theme)}`
}

const ATTR_ESCAPE: Readonly<Record<string, string>> = {
  '&': '&amp;',
  '"': '&quot;',
  '<': '&lt;',
  '>': '&gt;',
}

function escape_attr(value: string): string {
  return value.replace(/[&"<>]/g, (ch) => ATTR_ESCAPE[ch] ?? ch)
}

function is_safe_attr_name(name: string): boolean {
  return SAFE_ATTR_NAME.test(name) && !/^on/i.test(name)
}

function serialize_attr(name: string, value: string | boolean): string {
  if (!is_safe_attr_name(name) || value === false) return ''
  if (value === true) return ` ${name}`
  return ` ${name}="${escape_attr(value)}"`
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
    .map(([name, value]) => serialize_attr(name, value))
    .join('')
  const body = (item.content ?? '')
    .replace(/<\/script/gi, '<\\/script')
    .replace(/<!--/g, '<\\!--')
  const close = `</scr${'ipt>'}`

  return `<script${attrs}>${body}${close}`
}

function prefers_dark(host: _BrowserHost): boolean {
  return host.matchMedia?.('(prefers-color-scheme: dark)').matches === true
}

/**
 * Reads the currently active color scheme on the document root.
 */
export function readCurrentTheme(): ResolvedTheme {
  const host = browser_host()
  const attr = host.document?.documentElement.dataset.theme

  if (attr === 'dark' || attr === 'light') return attr
  return prefers_dark(host) ? 'dark' : 'light'
}

/**
 * Applies and persists the user's chosen color scheme.
 */
export function applyThemeChoice(next: ResolvedTheme): void {
  const host = browser_host()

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

interface _ScrollRevealNode {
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
  node: _ScrollRevealNode,
  idleMs = 900,
): { destroy(): void } {
  let timer: ReturnType<typeof setTimeout> | undefined

  const on_scroll = (): void => {
    node.dataset.scrolling = 'true'
    clearTimeout(timer)
    timer = setTimeout(() => {
      delete node.dataset.scrolling
    }, idleMs)
  }

  node.addEventListener('scroll', on_scroll, { passive: true })

  return {
    destroy(): void {
      clearTimeout(timer)
      node.removeEventListener('scroll', on_scroll)
    },
  }
}

export const HEADER_NAV_WIDE_REM = 25.5
export const HEADER_NAV_MEDIUM_REM = 17.5
export const HEADER_NAV_COMPACT_REM = 13.5

const NAV_LINK_PAD_REM = 1.5
const NAV_LINK_GAP_REM = 0.25
const NAV_MORE_REM = 4.9

const NARROW_LABEL_CHARS: ReadonlySet<string> = new Set([
  ' ',
  '.',
  ',',
  '-',
  ':',
  ';',
  '!',
  'i',
  'j',
  'l',
  't',
  'f',
  'r',
  'I',
])

const WIDE_LABEL_CHARS: ReadonlySet<string> = new Set([
  'M',
  'W',
  'm',
  'w',
  '@',
  '%',
])

export type HeaderNavHideBreakpoint = 'none' | 'compact' | 'medium'
export type HeaderNavShowBreakpoint = 'always' | 'medium' | 'compact'
export type HeaderNavMoreVisibility =
  | 'none'
  | 'compact'
  | 'medium'
  | 'always'

export interface HeaderNavTierCounts {
  readonly wide: number
  readonly medium: number
  readonly compact: number
}

export interface HeaderNavInlineEntry<T> {
  readonly item: T
  readonly index: number
  readonly hideBelow: HeaderNavHideBreakpoint
}

export interface HeaderNavOverflowEntry<T> {
  readonly item: T
  readonly index: number
  readonly showBelow: HeaderNavShowBreakpoint
}

export interface HeaderNavLayout<T> {
  readonly hasMore: boolean
  readonly moreVisibility: HeaderNavMoreVisibility
  readonly counts: HeaderNavTierCounts
  readonly inline: readonly HeaderNavInlineEntry<T>[]
  readonly overflow: readonly HeaderNavOverflowEntry<T>[]
}

export interface HeaderNavMoreActive {
  readonly wide: boolean
  readonly medium: boolean
  readonly compact: boolean
}

function is_wide_script(ch: string): boolean {
  return (ch.codePointAt(0) ?? 0) > 0x2e7f
}

function is_upper_ascii(ch: string): boolean {
  return ch >= 'A' && ch <= 'Z'
}

function estimate_char_rem(ch: string): number {
  if (is_wide_script(ch)) return 0.9
  if (WIDE_LABEL_CHARS.has(ch)) return 0.66
  if (NARROW_LABEL_CHARS.has(ch)) return 0.34
  return is_upper_ascii(ch) ? 0.58 : 0.5
}

/**
 * Deterministic SSR-safe width estimate (in `rem`) for a single header nav
 * link (`font-size: 0.875rem`, `padding-inline: 0.75rem`).
 */
export function estimateNavLabelRem(label: string): number {
  let width = NAV_LINK_PAD_REM

  for (const ch of label) {
    width += estimate_char_rem(ch)
  }
  return width
}

function label_of_nav_item<T>(item: T): string {
  if (typeof item === 'string') return item
  if (!item || typeof item !== 'object') return ''
  const label = Reflect.get(item, 'label') as unknown

  return typeof label === 'string' ? label : ''
}

function total_nav_width_rem(widths: readonly number[]): number {
  if (widths.length === 0) return 0
  let total = (widths.length - 1) * NAV_LINK_GAP_REM

  for (const width of widths) total += width
  return total
}

function fit_nav_inline_count(
  widths: readonly number[],
  budget: number,
): number {
  if (total_nav_width_rem(widths) <= budget) return widths.length
  let used = NAV_MORE_REM
  let count = 0

  for (const width of widths) {
    const next = used + width + NAV_LINK_GAP_REM

    if (next > budget) break
    used = next
    count += 1
  }
  return count
}

function resolve_tier_counts(
  widths: readonly number[],
): HeaderNavTierCounts {
  const wide = fit_nav_inline_count(widths, HEADER_NAV_WIDE_REM)
  const medium = Math.min(
    wide,
    fit_nav_inline_count(widths, HEADER_NAV_MEDIUM_REM),
  )
  const compact = Math.min(
    medium,
    fit_nav_inline_count(widths, HEADER_NAV_COMPACT_REM),
  )

  return { wide, medium, compact }
}

function resolve_more_visibility(
  count: number,
  tiers: HeaderNavTierCounts,
): HeaderNavMoreVisibility {
  if (tiers.compact >= count) return 'none'
  if (tiers.medium >= count) return 'compact'
  return tiers.wide >= count ? 'medium' : 'always'
}

function inline_hide_below(
  index: number,
  tiers: HeaderNavTierCounts,
): HeaderNavHideBreakpoint {
  if (index < tiers.compact) return 'none'
  return index < tiers.medium ? 'compact' : 'medium'
}

function overflow_show_below(
  index: number,
  tiers: HeaderNavTierCounts,
): HeaderNavShowBreakpoint {
  if (index >= tiers.wide) return 'always'
  return index >= tiers.medium ? 'medium' : 'compact'
}

/**
 * Partitions header nav links into deterministic CSS container-query tiers
 * measured against the actual `.p-topbar-nav` inline-size (`p-nav`) and
 * each item's SSR-estimated label width, ensuring zero post-mount
 * measurement and zero layout shift (CLS):
 *
 * - Wide (`p-nav >= 26rem`)
 * - Medium (`18rem <= p-nav < 26rem`)
 * - Compact (`p-nav < 18rem`, while `< 1024px` switches to the mobile drawer)
 */
export function buildHeaderNavLayout<T>(
  items: readonly T[],
): HeaderNavLayout<T> {
  const count = items.length
  const widths = items.map((item) =>
    estimateNavLabelRem(label_of_nav_item(item)),
  )
  const counts = resolve_tier_counts(widths)
  const moreVisibility = resolve_more_visibility(count, counts)
  const hasMore = moreVisibility !== 'none'

  const inline = items.slice(0, counts.wide).map((item, index) => ({
    item,
    index,
    hideBelow: inline_hide_below(index, counts),
  }))

  const overflow = hasMore
    ? items
        .map((item, index) => ({ item, index }))
        .filter(({ index }) => index >= counts.compact)
        .map(({ item, index }) => ({
          item,
          index,
          showBelow: overflow_show_below(index, counts),
        }))
    : []

  return { hasMore, moreVisibility, counts, inline, overflow }
}

function is_overflow_active(
  visible: number,
  total: number,
  activeIndex: number,
): boolean {
  return visible < total && activeIndex >= visible
}

/**
 * Resolves which `p-nav` container-query tiers should highlight the "More"
 * trigger when the active nav item sits inside the overflow partition.
 */
export function resolveHeaderNavMoreActive(
  counts: HeaderNavTierCounts,
  total: number,
  activeIndex: number,
): HeaderNavMoreActive {
  if (activeIndex < 0 || activeIndex >= total) {
    return { wide: false, medium: false, compact: false }
  }
  return {
    wide: is_overflow_active(counts.wide, total, activeIndex),
    medium: is_overflow_active(counts.medium, total, activeIndex),
    compact: is_overflow_active(counts.compact, total, activeIndex),
  }
}

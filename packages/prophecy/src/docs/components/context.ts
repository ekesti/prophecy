import { getContext, setContext, untrack } from 'svelte'

import { resolve_string } from '../../runtime'

export type CalloutType =
  | 'note'
  | 'info'
  | 'tip'
  | 'important'
  | 'warning'
  | 'caution'
  | 'danger'

export interface TabSeed {
  readonly label: string
  readonly value?: string
  readonly badge?: string
}

export interface TabItem {
  readonly id: string
  readonly panelId: string
  readonly label: string
  readonly value: string
  readonly badge?: string
}

/**
 * Builds initial SSR-ready tab descriptors from optional pre-seeded tab
 * metadata so tablists render buttons on the server with zero layout
 * shift.
 */
export function seedTabItems(
  prefix: string,
  seeds: readonly TabSeed[] | undefined,
): TabItem[] {
  if (!seeds?.length) return []
  return seeds.map((seed, index) => ({
    id: `${prefix}-tab-${index}`,
    panelId: `${prefix}-panel-${index}`,
    label: seed.label,
    value: seed.value ?? seed.label,
    badge: seed.badge,
  }))
}

export interface TabsRegistration {
  readonly index: number
  readonly id: string
  readonly panelId: string
  readonly value: string
}

export interface TabsContext {
  register(input: {
    readonly label: string
    readonly value?: string
    readonly badge?: string
  }): TabsRegistration
  unregister(id: string): void
  isActive(value: string, index: number): boolean
}

const TABS_KEY = Symbol('prophecy:tabs')
const CODE_GROUP_KEY = Symbol('prophecy:code-group')

const ALERT_TYPES: ReadonlySet<string> = new Set<CalloutType>([
  'note',
  'info',
  'tip',
  'important',
  'warning',
  'caution',
  'danger',
])

const CALLOUT_FALLBACKS: Readonly<Record<CalloutType, string>> = {
  note: 'Note',
  info: 'Info',
  tip: 'Tip',
  important: 'Important',
  warning: 'Warning',
  caution: 'Caution',
  danger: 'Danger',
}

/**
 * Resolves a localized docs UI string with an English fallback.
 */
export function docString(
  path: readonly string[],
  fallback: string,
): string {
  return resolve_string(path) ?? fallback
}

const BOOL_STRINGS: Readonly<Record<string, boolean>> = {
  '': true,
  'true': true,
  'false': false,
}

/**
 * Normalizes a Comark/MDC boolean or string attribute into a boolean.
 */
export function toBool(
  value: boolean | string | undefined,
  fallback = false,
): boolean {
  if (typeof value === 'boolean') return value
  if (typeof value !== 'string') return fallback

  return BOOL_STRINGS[value.trim().toLowerCase()] ?? fallback
}

/**
 * Checks whether a blockquote `as` attribute represents a callout alert.
 */
export function parseCalloutType(
  value: string | undefined,
): CalloutType | undefined {
  if (!value) return undefined
  const lower = value.trim().toLowerCase()

  return ALERT_TYPES.has(lower) ? (lower as CalloutType) : undefined
}

/**
 * Returns the localized default title for a callout type.
 */
export function calloutLabel(type: CalloutType): string {
  return docString(['docs', 'callout', type], CALLOUT_FALLBACKS[type])
}

export function setTabsContext(ctx: TabsContext): void {
  setContext(TABS_KEY, ctx)
}

export function getTabsContext(): TabsContext | undefined {
  return getContext<TabsContext | undefined>(TABS_KEY)
}

export function setCodeGroupContext(ctx: TabsContext): void {
  setContext(CODE_GROUP_KEY, ctx)
}

export function getCodeGroupContext(): TabsContext | undefined {
  return getContext<TabsContext | undefined>(CODE_GROUP_KEY)
}

/**
 * Creates a deterministic tab-registration helper shared by `Tabs` and
 * `CodeGroup`.
 */
export function makeTabRegistrar(options: {
  readonly prefix: string
  readonly getItems: () => TabItem[]
  readonly getActive: () => string | undefined
}): TabsContext {
  let seq = 0

  return {
    register(input) {
      return untrack(() => {
        const items = options.getItems()
        const index = seq
        seq += 1
        const id = `${options.prefix}-tab-${index}`
        const panelId = `${options.prefix}-panel-${index}`
        const entry: TabItem = {
          id,
          panelId,
          get label() {
            return input.label
          },
          get value() {
            return input.value ?? input.label
          },
          get badge() {
            return input.badge
          },
        }
        const existing = items.findIndex((item) => item.id === id)

        if (existing >= 0) items[existing] = entry
        else items.push(entry)

        return {
          index,
          id,
          panelId,
          get value() {
            return input.value ?? input.label
          },
        }
      })
    },
    unregister(id) {
      untrack(() => {
        const items = options.getItems()
        const idx = items.findIndex((item) => item.id === id)

        if (idx >= 0) items.splice(idx, 1)
      })
    },
    isActive(value, index) {
      const current = options.getActive()

      if (current === undefined) return index === 0

      return current === value
    },
  }
}

export const TAB_SYNC_EVENT = 'prophecy:tabs-sync'

export interface TabSyncDetail {
  readonly group: string
  readonly value: string
}

interface _StorageLike {
  getItem(key: string): string | null
  setItem(key: string, value: string): void
}

interface _EventHost {
  readonly localStorage?: _StorageLike
  dispatchEvent?(event: Event): boolean
  addEventListener?(type: string, listener: (event: Event) => void): void
  removeEventListener?(type: string, listener: (event: Event) => void): void
}

function browser_host(): _EventHost {
  return globalThis as unknown as _EventHost
}

/**
 * Reads a persisted tab group selection from `localStorage` when available.
 */
export function readTabGroup(group: string): string | undefined {
  try {
    const stored = browser_host().localStorage?.getItem(
      `prophecy:tabs:${group}`,
    )

    return stored ?? undefined
  } catch {
    return undefined
  }
}

/**
 * Persists a tab group selection and broadcasts it to sibling tab groups.
 */
export function writeTabGroup(group: string, value: string): void {
  const host = browser_host()

  try {
    host.localStorage?.setItem(`prophecy:tabs:${group}`, value)
  } catch {
    // Ignore storage quota or private-browsing failures.
  }

  if (typeof host.dispatchEvent === 'function') {
    const detail: TabSyncDetail = { group, value }

    host.dispatchEvent(new CustomEvent(TAB_SYNC_EVENT, { detail }))
  }
}

/**
 * Subscribes to cross-component tab group sync events and returns an
 * unsubscribe function.
 */
export function subscribeTabGroup(
  group: string,
  onChange: (value: string) => void,
): () => void {
  const host = browser_host()

  if (typeof host.addEventListener !== 'function') return () => undefined

  const handler = (event: Event): void => {
    const { detail } = event as CustomEvent<TabSyncDetail>

    if (detail?.group === group) onChange(detail.value)
  }

  host.addEventListener(TAB_SYNC_EVENT, handler)

  return () => {
    host.removeEventListener?.(TAB_SYNC_EVENT, handler)
  }
}

const TAB_KEY_MOVES: Readonly<
  Record<string, (current: number, total: number) => number>
> = {
  ArrowRight: (current, total) => (current + 1) % total,
  ArrowLeft: (current, total) => (current - 1 + total) % total,
  Home: () => 0,
  End: (_current, total) => total - 1,
}

/**
 * Computes the next tab index for horizontal keyboard navigation.
 */
export function nextTabIndex(
  key: string,
  current: number,
  total: number,
): number | undefined {
  if (total < 1) return undefined
  const move = TAB_KEY_MOVES[key]

  return move ? move(current, total) : undefined
}

interface _TabButtonLike {
  scrollIntoView(options?: {
    readonly behavior?: 'auto' | 'instant' | 'smooth'
    readonly block?: 'start' | 'center' | 'end' | 'nearest'
    readonly inline?: 'start' | 'center' | 'end' | 'nearest'
  }): void
}

export interface TabListLike {
  querySelectorAll(selector: string): ArrayLike<_TabButtonLike>
}

/**
 * Scrolls a tab button into view inside a horizontally scrollable tab rail.
 */
export function scrollTabIntoView(
  tablist: TabListLike | undefined,
  index: number,
  reducedMotion: boolean,
): void {
  const target = tablist?.querySelectorAll('[role="tab"]')[index]

  target?.scrollIntoView({
    behavior: reducedMotion ? 'instant' : 'smooth',
    block: 'nearest',
    inline: 'nearest',
  })
}

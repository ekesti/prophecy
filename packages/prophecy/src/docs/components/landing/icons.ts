/**
 * Curated Lucide icon registry for landing blocks (`icon = "layers"`),
 * loaded lazily via dynamic `import()` so plain docs pages never bundle all
 * 39 icon components or their Vite preload table eagerly. Unknown names
 * draw no icon.
 */
import type { Component } from 'svelte'

import type { LandingIconLoader } from './icons-loaders'

export type LandingIcon = Component<{
  'size'?: number | string
  'strokeWidth'?: number | string
  'aria-hidden'?: boolean | 'true' | 'false'
  'class'?: string
}>

interface _IconsLoaderModule {
  readonly ICON_LOADERS: Readonly<Record<string, LandingIconLoader>>
}

const ICON_NAMES: ReadonlySet<string> = new Set([
  'accessibility',
  'app-window',
  'bell',
  'blocks',
  'book-open',
  'bot',
  'boxes',
  'bug',
  'code',
  'cpu',
  'flask',
  'folder',
  'gauge',
  'globe',
  'image',
  'key',
  'keyboard',
  'languages',
  'layers',
  'layout',
  'menu',
  'monitor',
  'pointer',
  'move',
  'package',
  'palette',
  'panels',
  'puzzle',
  'reload',
  'rocket',
  'scroll',
  'settings',
  'shield',
  'sparkles',
  'terminal',
  'timer',
  'type',
  'wand',
  'zap',
])

const iconCache = new Map<string, LandingIcon>()
const pendingLoads = new Map<string, Promise<LandingIcon | undefined>>()
let loadersPromise: Promise<_IconsLoaderModule> | undefined

function get_loaders(): Promise<_IconsLoaderModule> {
  loadersPromise ??= import('./icons-loaders')
  return loadersPromise
}

export function hasLandingIcon(name: string | undefined): name is string {
  return Boolean(name && ICON_NAMES.has(name))
}

export function getCachedLandingIcon(
  name: string | undefined,
): LandingIcon | undefined {
  return name ? iconCache.get(name) : undefined
}

async function fetch_landing_icon(
  name: string,
): Promise<LandingIcon | undefined> {
  const { ICON_LOADERS } = await get_loaders()
  const loader = ICON_LOADERS[name]

  if (!loader) return undefined
  const mod = await loader()

  iconCache.set(name, mod.default)
  return mod.default
}

export function loadLandingIcon(
  name: string | undefined,
): Promise<LandingIcon | undefined> {
  if (!hasLandingIcon(name)) return Promise.resolve(undefined)
  const cached = iconCache.get(name)

  if (cached) return Promise.resolve(cached)
  const inflight = pendingLoads.get(name)

  if (inflight) return inflight
  const promise = fetch_landing_icon(name).finally(() => {
    pendingLoads.delete(name)
  })

  pendingLoads.set(name, promise)
  return promise
}

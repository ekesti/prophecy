import type { Dirent } from 'node:fs'
import { readdir, realpath, stat } from 'node:fs/promises'
import { extname, join, posix, resolve as resolve_path } from 'node:path'

import { parse_segment } from '#src/content/entry.ts'
import { is_flat_locale_layout } from '#src/content/scan.ts'
import type { MountedSource } from '#src/content/scan.ts'

const ASSETS_DIR = '_assets'

const MIME_BY_EXT: Readonly<Record<string, string>> = {
  '.png': 'image/png',
  '.jpg': 'image/jpeg',
  '.jpeg': 'image/jpeg',
  '.gif': 'image/gif',
  '.webp': 'image/webp',
  '.avif': 'image/avif',
  '.svg': 'image/svg+xml',
  '.ico': 'image/x-icon',
  '.pdf': 'application/pdf',
}

/**
 * Supported co-located content asset file extensions.
 */
export const ASSET_EXTENSIONS: ReadonlySet<string> = new Set(
  Object.keys(MIME_BY_EXT),
)

/**
 * Returns the HTTP `Content-Type` for a content asset path.
 */
export function asset_mime_type(path: string): string {
  return (
    MIME_BY_EXT[extname(path).toLowerCase()] ?? 'application/octet-stream'
  )
}

async function list(dir: string): Promise<Dirent[] | undefined> {
  try {
    return await readdir(dir, { withFileTypes: true })
  } catch {
    return undefined
  }
}

async function safe_realpath(dir: string): Promise<string> {
  try {
    return await realpath(dir)
  } catch {
    return resolve_path(dir)
  }
}

async function stat_kind(full: string): Promise<'dir' | 'file' | 'other'> {
  try {
    const info = await stat(full)

    if (info.isDirectory()) return 'dir'
    return info.isFile() ? 'file' : 'other'
  } catch {
    return 'other'
  }
}

async function entry_kind(
  entry: Dirent,
  full: string,
): Promise<'dir' | 'file' | 'other'> {
  if (entry.isDirectory()) return 'dir'
  if (entry.isFile()) return 'file'
  return entry.isSymbolicLink() ? stat_kind(full) : 'other'
}

function is_ignored_asset_name(name: string): boolean {
  if (name === ASSETS_DIR) return false
  return name.startsWith('_') || name.startsWith('.')
}

function is_asset_file(name: string): boolean {
  return ASSET_EXTENSIONS.has(extname(name).toLowerCase())
}

function join_rel(prefix: string, name: string): string {
  return prefix ? `${prefix}/${name}` : name
}

function public_segments(rel: string): string {
  const parts = rel.split('/')
  const leaf = parts.pop() ?? ''
  const dirs = parts.map((segment) =>
    segment === ASSETS_DIR ? segment : parse_segment(segment).name,
  )

  return [...dirs, leaf].join('/')
}

interface _AssetHit {
  readonly url: string
  readonly absolute: string
}

async function walk_asset_entry(
  entry: Dirent,
  dir: string,
  prefix: string,
  visited: Set<string>,
): Promise<readonly _AssetHit[]> {
  if (is_ignored_asset_name(entry.name)) return []

  const full = join(dir, entry.name)
  const rel = join_rel(prefix, entry.name)
  const kind = await entry_kind(entry, full)

  if (kind === 'dir') return walk_assets(full, rel, visited)
  return kind === 'file' && is_asset_file(entry.name)
    ? [{ url: public_segments(rel), absolute: full }]
    : []
}

async function walk_assets(
  dir: string,
  prefix = '',
  visited = new Set<string>(),
): Promise<_AssetHit[]> {
  const real = await safe_realpath(dir)

  if (visited.has(real)) return []
  visited.add(real)

  const entries = await list(dir)

  if (!entries) return []
  const nested = await Promise.all(
    entries.map((entry) => walk_asset_entry(entry, dir, prefix, visited)),
  )

  return nested.flat()
}

function prefix_url(prefix: string, rel: string): string {
  const clean = prefix ? `${prefix}/${rel}` : rel

  return `/${clean.replace(/^\/+/, '')}`
}

async function scan_shared_assets(content: string): Promise<_AssetHit[]> {
  const hits = await walk_assets(join(content, ASSETS_DIR))

  return hits.map(({ url, absolute }) => ({
    url: prefix_url(ASSETS_DIR, url),
    absolute,
  }))
}

async function scan_locale_assets(
  content: string,
  locale: string,
  base: string,
): Promise<_AssetHit[]> {
  const hits = await walk_assets(join(content, locale))
  const prefix = locale === base ? '' : locale

  return hits.map(({ url, absolute }) => ({
    url: prefix_url(prefix, url),
    absolute,
  }))
}

async function scan_mounted_assets(
  root: string,
  mounted: MountedSource,
): Promise<_AssetHit[]> {
  const dir = resolve_path(root, mounted.source)
  const hits = await walk_assets(dir)

  return hits.map(({ url, absolute }) => ({
    url: prefix_url(mounted.id, url),
    absolute,
  }))
}

async function scan_local_assets(
  root: string,
  locales: readonly string[],
  base: string,
): Promise<_AssetHit[]> {
  const content = join(root, 'content')
  const entries = await list(content)

  if (!entries) return []

  const dirs = new Set(
    entries.filter((entry) => entry.isDirectory()).map(({ name }) => name),
  )

  if (is_flat_locale_layout(locales, base, dirs)) {
    const hits = await walk_assets(content)

    return hits.map(({ url, absolute }) => ({
      url: prefix_url('', url),
      absolute,
    }))
  }

  const [shared, per_locale] = await Promise.all([
    dirs.has(ASSETS_DIR)
      ? scan_shared_assets(content)
      : Promise.resolve([]),
    Promise.all(
      locales
        .filter((locale) => dirs.has(locale))
        .map((locale) => scan_locale_assets(content, locale, base)),
    ),
  ])

  return [...shared, ...per_locale.flat()]
}

/**
 * Scans co-located non-Markdown assets (images, SVGs, PDFs) inside content
 * directories and mounted sources, returning a sorted map of public URL
 * paths (e.g. `"/guides/arch.png"`) to absolute file paths.
 */
export async function scan_content_assets(
  root: string,
  locales: readonly string[],
  base: string,
  mounted: readonly MountedSource[] = [],
): Promise<ReadonlyMap<string, string>> {
  const [local, external] = await Promise.all([
    scan_local_assets(root, locales, base),
    Promise.all(mounted.map((item) => scan_mounted_assets(root, item))),
  ])
  const all = [...local, ...external.flat()].toSorted((a, b) =>
    a.url.localeCompare(b.url),
  )
  const map = new Map<string, string>()

  for (const { url, absolute } of all) {
    if (!map.has(url)) map.set(url, absolute)
  }

  return map
}

function normalize_relative_asset(
  entry_key: string,
  raw_src: string,
): string | undefined {
  const dir = posix.dirname(entry_key)
  const normalized = posix.normalize(
    dir === '.' ? raw_src : `${dir}/${raw_src}`,
  )

  return normalized === '..' || normalized.startsWith('../')
    ? undefined
    : public_segments(normalized)
}

/**
 * Resolves a relative asset reference from an entry key to its public URL
 * path, checking `assets`.
 */
export function resolve_relative_asset_url(
  assets: ReadonlyMap<string, string>,
  entry_key: string,
  locale: string,
  base: string,
  raw_src: string,
): string | undefined {
  const clean = normalize_relative_asset(entry_key, raw_src)

  if (!clean) return undefined
  const candidates = [
    prefix_url(locale === base ? '' : locale, clean),
    prefix_url('', clean),
  ]

  return candidates.find((url) => assets.has(url))
}

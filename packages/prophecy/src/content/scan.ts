import type { Dirent } from 'node:fs'
import { readdir, realpath, stat } from 'node:fs/promises'
import { join, relative, resolve as resolve_path } from 'node:path'

import { error } from '#src/diagnostics.ts'
import type { Diagnostic } from '#src/diagnostics.ts'
import type { CollectionSource } from '#src/spec/validate.ts'

/**
 * A Markdown file found under a locale folder or mounted collection source.
 */
export interface FoundFile {
  readonly locale: string
  /**
   * Path inside the locale folder without `.md`.
   */
  readonly key: string
  readonly absolute: string
  /**
   * Path relative to the site root (or source root for mounted
   * collections).
   */
  readonly file: string
}

/**
 * External or relative directory mounted directly as a collection's
 * content.
 */
export interface MountedSource {
  readonly id: string
  readonly source: string
  readonly origin?: CollectionSource
}

export interface Scan {
  readonly files: readonly FoundFile[]
  readonly diagnostics: readonly Diagnostic[]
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

function is_ignored_name(name: string): boolean {
  return name.startsWith('_') || name.startsWith('.')
}

function relative_entry(prefix: string, name: string): string {
  return prefix ? `${prefix}/${name}` : name
}

async function walk_entry(
  entry: Dirent,
  dir: string,
  prefix: string,
  visited: Set<string>,
): Promise<string[]> {
  if (is_ignored_name(entry.name)) return []

  const full = join(dir, entry.name)
  const rel = relative_entry(prefix, entry.name)
  const kind = await entry_kind(entry, full)

  if (kind === 'dir') return walk_markdown(full, rel, visited)
  return kind === 'file' && entry.name.endsWith('.md') ? [rel] : []
}

async function walk_markdown(
  dir: string,
  prefix = '',
  visited = new Set<string>(),
): Promise<string[]> {
  const real = await safe_realpath(dir)

  if (visited.has(real)) return []
  visited.add(real)

  const entries = await list(dir)

  if (!entries) return []
  const nested = await Promise.all(
    entries.map((entry) => walk_entry(entry, dir, prefix, visited)),
  )

  return nested.flat()
}

function to_found_file(
  root: string,
  base: string,
  locale: string,
  name: string,
): FoundFile {
  const absolute = join(base, name)

  return {
    locale,
    key: name.slice(0, -'.md'.length),
    absolute,
    file: relative(root, absolute),
  }
}

async function scan_dir_as_locale(
  root: string,
  base: string,
  locale: string,
): Promise<FoundFile[]> {
  const names = await walk_markdown(base)

  return names
    .map((name) => to_found_file(root, base, locale, name))
    .toSorted((a, b) => a.key.localeCompare(b.key))
}

async function scan_locale(
  root: string,
  content: string,
  locale: string,
): Promise<FoundFile[]> {
  return scan_dir_as_locale(root, join(content, locale), locale)
}

function source_path(origin: CollectionSource | undefined): string {
  return origin?.path ? `${origin.path}.source` : 'source'
}

async function scan_mounted_source(
  root: string,
  mounted: MountedSource,
  base: string,
): Promise<Scan> {
  const dir = resolve_path(root, mounted.source)
  const entries = await list(dir)

  if (entries === undefined) {
    return {
      files: [],
      diagnostics: [
        error(`Source directory not found: "${mounted.source}"`, {
          file: mounted.origin?.file,
          path: source_path(mounted.origin),
        }),
      ],
    }
  }

  const names = await walk_markdown(dir)
  const files = names
    .map((name): FoundFile => {
      const absolute = join(dir, name)

      return {
        locale: base,
        key: `${mounted.id}/${name.slice(0, -'.md'.length)}`,
        absolute,
        file: name,
      }
    })
    .toSorted((a, b) => a.key.localeCompare(b.key))

  return { files, diagnostics: [] }
}

function stray_file(name: string, file: string): Diagnostic[] {
  return name.endsWith('.toml')
    ? []
    : [error('Content must live in a locale folder', { file })]
}

function stray_dir(
  name: string,
  file: string,
  locales: readonly string[],
): Diagnostic[] {
  if (locales.includes(name)) return []
  const near = locales.find(
    (tag) => tag.toLowerCase() === name.toLowerCase(),
  )

  return [
    error(
      near
        ? `Rename to "${near}" to match i18n.locales`
        : `"${name}" is not a configured locale`,
      { file },
    ),
  ]
}

function stray(
  root: string,
  content: string,
  entry: Dirent,
  locales: readonly string[],
): Diagnostic[] {
  if (is_ignored_name(entry.name)) return []

  const file = relative(root, join(content, entry.name))

  if (entry.isFile()) return stray_file(entry.name, file)
  return entry.isDirectory() ? stray_dir(entry.name, file, locales) : []
}

/**
 * Returns true when a single-locale site omits `content/<default>/` and
 * places its Markdown entries directly inside `content/`.
 */
export function is_flat_locale_layout(
  locales: readonly string[],
  base: string,
  present_dirs: ReadonlySet<string>,
): boolean {
  return locales.length === 1 && !present_dirs.has(base)
}

function missing_base_diagnostics(
  present: ReadonlySet<string>,
  base: string,
  has_mounted: boolean,
): Diagnostic[] {
  if (present.has(base) || has_mounted) return []
  return [
    error(`The default locale needs a folder: content/${base}`, {
      file: 'content',
    }),
  ]
}

async function scan_content_dir(
  root: string,
  locales: readonly string[],
  base: string,
  has_mounted: boolean,
): Promise<Scan> {
  const content = join(root, 'content')
  const entries = (await list(content))?.toSorted((a, b) =>
    a.name.localeCompare(b.name),
  )

  if (entries === undefined) {
    return {
      files: [],
      diagnostics: has_mounted
        ? []
        : [error('No content folder', { file: 'content' })],
    }
  }

  const present = new Set(
    entries.filter((entry) => entry.isDirectory()).map(({ name }) => name),
  )

  if (is_flat_locale_layout(locales, base, present)) {
    return {
      files: await scan_dir_as_locale(root, content, base),
      diagnostics: [],
    }
  }

  const found = await Promise.all(
    locales
      .filter((locale) => present.has(locale))
      .map((locale) => scan_locale(root, content, locale)),
  )

  return {
    files: found.flat(),
    diagnostics: [
      ...missing_base_diagnostics(present, base, has_mounted),
      ...entries.flatMap((entry) => stray(root, content, entry, locales)),
    ],
  }
}

/**
 * Lists every entry under `content/<locale>/` for configured locales and
 * any mounted collection `source` directories, reporting anything in
 * `content/` that is not a locale folder or a collection spec.
 */
export async function scan_content(
  root: string,
  locales: readonly string[],
  base: string,
  mounted: readonly MountedSource[] = [],
): Promise<Scan> {
  const [local, external] = await Promise.all([
    scan_content_dir(root, locales, base, mounted.length > 0),
    Promise.all(
      mounted.map((item) => scan_mounted_source(root, item, base)),
    ),
  ])

  return {
    files: [...local.files, ...external.flatMap(({ files }) => files)],
    diagnostics: [
      ...local.diagnostics,
      ...external.flatMap(({ diagnostics }) => diagnostics),
    ],
  }
}

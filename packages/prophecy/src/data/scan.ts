import type { Dirent } from 'node:fs'
import { access, readdir } from 'node:fs/promises'
import { join, relative } from 'node:path'

import { error } from '#src/diagnostics.ts'
import type { Diagnostic } from '#src/diagnostics.ts'

/**
 * Reserved directory name under `content/` (for locale-invariant base data)
 * and under `content/<locale>/` (for localized data overlays).
 */
export const DATA_DIR = '_data'

/**
 * Reserved filename under `content/<locale>/` (and optionally `content/`)
 * holding localized UI strings and templates.
 */
export const STRINGS_FILE = '_strings.toml'

/**
 * A TOML file found under `content/_data/`, `content/<locale>/_data/`, or
 * `content/<locale>/_strings.toml`.
 */
export interface FoundDataFile {
  readonly kind: 'data' | 'strings'
  /**
   * Locale tag, or `undefined` for a locale-invariant base file.
   */
  readonly locale?: string
  /**
   * Path inside `_data/` without `.toml` (or `'_strings'` for string
   * files).
   */
  readonly key: string
  readonly absolute: string
  /**
   * Path relative to the site root.
   */
  readonly file: string
}

export interface DataScan {
  readonly files: readonly FoundDataFile[]
  readonly diagnostics: readonly Diagnostic[]
}

async function list(dir: string): Promise<Dirent[] | undefined> {
  try {
    return await readdir(dir, { withFileTypes: true })
  } catch {
    return undefined
  }
}

async function list_recursive(dir: string): Promise<Dirent[]> {
  try {
    return await readdir(dir, { recursive: true, withFileTypes: true })
  } catch {
    return []
  }
}

async function exists(path: string): Promise<boolean> {
  try {
    await access(path)
    return true
  } catch {
    return false
  }
}

function to_key(base: string, absolute: string): string {
  return relative(base, absolute)
    .split(/[/\\]/)
    .join('/')
    .slice(0, -'.toml'.length)
}

async function scan_data_dir(
  root: string,
  dir: string,
  locale?: string,
): Promise<DataScan> {
  const entries = (await list_recursive(dir)).filter((entry) =>
    entry.isFile(),
  )
  const files: FoundDataFile[] = []
  const diagnostics: Diagnostic[] = []

  for (const entry of entries) {
    const absolute = join(entry.parentPath, entry.name)
    const file = relative(root, absolute)

    if (!entry.name.endsWith('.toml')) {
      diagnostics.push(error('Data files must use .toml', { file }))
      continue
    }
    files.push({
      kind: 'data',
      locale,
      key: to_key(dir, absolute),
      absolute,
      file,
    })
  }

  return {
    files: files.toSorted((a, b) => a.key.localeCompare(b.key)),
    diagnostics,
  }
}

async function scan_strings_file(
  root: string,
  dir: string,
  locale?: string,
): Promise<FoundDataFile[]> {
  const absolute = join(dir, STRINGS_FILE)

  if (!(await exists(absolute))) return []

  return [
    {
      kind: 'strings',
      locale,
      key: '_strings',
      absolute,
      file: relative(root, absolute),
    },
  ]
}

async function scan_locale(
  root: string,
  content: string,
  locale: string,
): Promise<DataScan> {
  const dir = join(content, locale)
  const [data, strings] = await Promise.all([
    scan_data_dir(root, join(dir, DATA_DIR), locale),
    scan_strings_file(root, dir, locale),
  ])

  return {
    files: [...data.files, ...strings],
    diagnostics: data.diagnostics,
  }
}

/**
 * Lists structured data under `content/_data/` and
 * `content/<locale>/_data/` (supporting arbitrary subfolders), plus
 * optional UI string files at `content/_strings.toml` and
 * `content/<locale>/_strings.toml`.
 */
export async function scan_data(
  root: string,
  locales: readonly string[],
): Promise<DataScan> {
  const content = join(root, 'content')
  const entries = await list(content)

  if (entries === undefined) return { files: [], diagnostics: [] }

  const dirs = new Set(
    entries.filter((entry) => entry.isDirectory()).map(({ name }) => name),
  )
  const [base_data, base_strings, localized] = await Promise.all([
    dirs.has(DATA_DIR)
      ? scan_data_dir(root, join(content, DATA_DIR))
      : Promise.resolve({ files: [], diagnostics: [] }),
    scan_strings_file(root, content),
    Promise.all(
      locales
        .filter((locale) => dirs.has(locale))
        .map((locale) => scan_locale(root, content, locale)),
    ),
  ])

  return {
    files: [
      ...base_data.files,
      ...base_strings,
      ...localized.flatMap(({ files }) => files),
    ],
    diagnostics: [
      ...base_data.diagnostics,
      ...localized.flatMap(({ diagnostics }) => diagnostics),
    ],
  }
}

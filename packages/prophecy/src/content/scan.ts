import type { Dirent } from 'node:fs'
import { readdir } from 'node:fs/promises'
import { join, relative } from 'node:path'

import { error } from '#src/diagnostics.ts'
import type { Diagnostic } from '#src/diagnostics.ts'

/**
 * A Markdown file found under a locale folder.
 */
export interface FoundFile {
  readonly locale: string
  /**
   * Path inside the locale folder without `.md`.
   */
  readonly key: string
  readonly absolute: string
  /**
   * Path relative to the site root.
   */
  readonly file: string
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

async function scan_locale(
  root: string,
  content: string,
  locale: string,
): Promise<FoundFile[]> {
  const base = join(content, locale)
  const names = await readdir(base, { recursive: true })

  return names
    .filter((name) => {
      if (!name.endsWith('.md')) return false
      return !name.split(/[/\\]/).some((part) => part.startsWith('_'))
    })
    .map((name) => {
      const absolute = join(base, name)

      return {
        locale,
        key: name.split(/[/\\]/).join('/').slice(0, -'.md'.length),
        absolute,
        file: relative(root, absolute),
      }
    })
    .toSorted((a, b) => a.key.localeCompare(b.key))
}

function stray_file(name: string, file: string): Diagnostic[] {
  return name.endsWith('.toml')
    ? []
    : [error('Content must live in a locale folder', { file })]
}

const DATA_DIR = '_data'

function allowed_dir(name: string, locales: readonly string[]): boolean {
  return name === DATA_DIR || locales.includes(name)
}

function stray(
  root: string,
  content: string,
  entry: Dirent,
  locales: readonly string[],
): Diagnostic[] {
  const file = relative(root, join(content, entry.name))

  if (entry.isFile()) return stray_file(entry.name, file)
  if (!entry.isDirectory() || allowed_dir(entry.name, locales)) return []

  const near = locales.find(
    (tag) => tag.toLowerCase() === entry.name.toLowerCase(),
  )

  return [
    error(
      near
        ? `Rename to "${near}" to match i18n.locales`
        : `"${entry.name}" is not a configured locale`,
      { file },
    ),
  ]
}

/**
 * Lists every entry under `content/<locale>/` for configured locales and
 * reports anything in `content/` that is not a locale folder or a
 * collection spec.
 */
export async function scan_content(
  root: string,
  locales: readonly string[],
  base: string,
): Promise<Scan> {
  const content = join(root, 'content')
  const entries = (await list(content))?.toSorted((a, b) =>
    a.name.localeCompare(b.name),
  )

  if (entries === undefined) {
    return {
      files: [],
      diagnostics: [error('No content folder', { file: 'content' })],
    }
  }

  const present = new Set(
    entries.filter((entry) => entry.isDirectory()).map(({ name }) => name),
  )
  const found = await Promise.all(
    locales
      .filter((locale) => present.has(locale))
      .map((locale) => scan_locale(root, content, locale)),
  )
  const missing_base = present.has(base)
    ? []
    : [
        error(`The default locale needs a folder: content/${base}`, {
          file: 'content',
        }),
      ]

  return {
    files: found.flat(),
    diagnostics: [
      ...missing_base,
      ...entries.flatMap((entry) => stray(root, content, entry, locales)),
    ],
  }
}

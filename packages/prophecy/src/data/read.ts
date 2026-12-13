import { readFile } from 'node:fs/promises'

import { parse as parse_toml, TomlError } from 'smol-toml'

import type { FoundDataFile } from '#src/data/scan.ts'
import { error } from '#src/diagnostics.ts'
import type { Diagnostic } from '#src/diagnostics.ts'

export type DataRecord = Readonly<Record<string, unknown>>

/**
 * One parsed TOML file under `content/_data/`, `content/<locale>/_data/`,
 * or `content/<locale>/_strings.toml`.
 */
export interface DataFile {
  readonly kind: 'data' | 'strings'
  /**
   * Locale tag, or `undefined` for a locale-invariant base file.
   */
  readonly locale?: string
  /**
   * Path inside `_data/` without `.toml` (e.g. `'home'`, `'pages/home'`),
   * or `'_strings'` for UI string files.
   */
  readonly key: string
  /**
   * Path relative to the site root.
   */
  readonly file: string
  readonly absolute: string
  readonly value: DataRecord
}

/**
 * All parsed structured data and UI string files of a site.
 */
export interface DataStore {
  /**
   * Locale-invariant base records (`content/_data/<key>.toml`).
   */
  readonly base: ReadonlyMap<string, DataFile>
  /**
   * Localized data overlays (`content/<locale>/_data/<key>.toml`).
   */
  readonly locales: ReadonlyMap<string, ReadonlyMap<string, DataFile>>
  /**
   * Optional base UI strings (`content/_strings.toml`).
   */
  readonly base_strings?: DataFile
  /**
   * Localized UI strings (`content/<locale>/_strings.toml`).
   */
  readonly strings: ReadonlyMap<string, DataFile>
}

async function parse_file(
  found: FoundDataFile,
): Promise<{ file?: DataFile; diagnostics: Diagnostic[] }> {
  let text: string

  try {
    text = await readFile(found.absolute, 'utf8')
  } catch {
    return { diagnostics: [error('File not found', { file: found.file })] }
  }

  try {
    const value = parse_toml(text)

    return { file: { ...found, value }, diagnostics: [] }
  } catch (reason) {
    if (!(reason instanceof TomlError)) throw reason
    return { diagnostics: [error(reason.message, { file: found.file })] }
  }
}

export async function read_data_files(
  files: readonly FoundDataFile[],
): Promise<{ files: DataFile[]; diagnostics: Diagnostic[] }> {
  const results = await Promise.all(files.map(parse_file))

  return {
    files: results.flatMap(({ file }) => (file ? [file] : [])),
    diagnostics: results.flatMap(({ diagnostics }) => diagnostics),
  }
}

function add_data_file(
  file: DataFile,
  base: Map<string, DataFile>,
  by_locale: Map<string, Map<string, DataFile>>,
): void {
  if (file.locale === undefined) base.set(file.key, file)
  else by_locale.get(file.locale)?.set(file.key, file)
}

export function index_data(
  locales: readonly string[],
  files: readonly DataFile[],
): DataStore {
  const base = new Map<string, DataFile>()
  const by_locale = new Map(
    locales.map((locale) => [locale, new Map<string, DataFile>()]),
  )
  const strings = new Map<string, DataFile>()
  let base_strings: DataFile | undefined

  for (const file of files) {
    if (file.kind === 'strings') {
      if (file.locale === undefined) base_strings = file
      else strings.set(file.locale, file)
    } else {
      add_data_file(file, base, by_locale)
    }
  }

  return { base, locales: by_locale, base_strings, strings }
}

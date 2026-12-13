import { readdir, readFile } from 'node:fs/promises'
import { join, relative } from 'node:path'

import { DATA_DIR } from '#src/data/scan.ts'
import { error } from '#src/diagnostics.ts'
import type { Diagnostic } from '#src/diagnostics.ts'
import type { Site } from '#src/resolve.ts'

/**
 * One `data('<key>', ...)` reference discovered in source code.
 */
export interface DeclaredData {
  readonly key: string
  /**
   * Source file relative to the site root.
   */
  readonly file: string
}

const DATA_CALL =
  /(?<![.\w$])data\s*\(\s*(?:'([^'\r\n]+)'|"([^"\r\n]+)")\s*,/g
const SOURCE_EXT = /\.(?:svelte|ts|mts|js|mjs)$/

/**
 * Extracts statically named `data('<key>', ...)` calls from source text.
 */
export function extract_data_from_source(
  source: string,
  file: string,
): DeclaredData[] {
  if (!source.includes('data')) return []

  const out: DeclaredData[] = []

  for (const match of source.matchAll(DATA_CALL)) {
    const key = match[1] ?? match[2]

    if (key) out.push({ key, file })
  }

  return out
}

async function list_sources(dir: string): Promise<string[]> {
  try {
    const entries = await readdir(dir, {
      recursive: true,
      withFileTypes: true,
    })

    return entries
      .filter((entry) => entry.isFile() && SOURCE_EXT.test(entry.name))
      .map((entry) => join(entry.parentPath, entry.name))
      .toSorted()
  } catch {
    return []
  }
}

/**
 * Scans `src/` inside a site root and collects every co-located
 * `data('<key>', ...)` reference.
 */
export async function collect_site_data(
  root: string,
  src_dir = 'src',
): Promise<DeclaredData[]> {
  const files = await list_sources(join(root, src_dir))
  const found = await Promise.all(
    files.map(async (absolute) => {
      const text = await readFile(absolute, 'utf8')

      return extract_data_from_source(text, relative(root, absolute))
    }),
  )

  return found.flat().toSorted((a, b) => a.key.localeCompare(b.key))
}

/**
 * Verifies that every co-located `data('<key>', ...)` call has a backing
 * file in `content/_data/<key>.toml` or
 * `content/<default>/_data/<key>.toml`.
 */
export function check_data_refs(
  site: Site,
  declared: readonly DeclaredData[],
): Diagnostic[] {
  const base_locale = site.spec.i18n.default
  const default_map = site.data.locales.get(base_locale)

  return declared
    .filter(({ key }) => !site.data.base.has(key) && !default_map?.has(key))
    .map(({ key, file }) =>
      error(
        `Missing data "${key}": add content/${DATA_DIR}/${key}.toml or content/${base_locale}/${DATA_DIR}/${key}.toml`,
        { file, path: key },
      ),
    )
}

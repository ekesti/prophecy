import { DATA_DIR } from '#src/data/scan'
import type { FoundDataFile } from '#src/data/scan'
import { error } from '#src/diagnostics'
import type { Diagnostic } from '#src/diagnostics'

/**
 * Enforces that every translated data file
 * (`content/<locale>/_data/<key>.toml`) has a counterpart in
 * `content/<default>/_data/<key>.toml` or `content/_data/<key>.toml`.
 */
export function check_data_identity(
  files: readonly FoundDataFile[],
  base_locale: string,
): Diagnostic[] {
  const data_files = files.filter(({ kind }) => kind === 'data')
  const known = new Set(
    data_files
      .filter(
        ({ locale }) => locale === undefined || locale === base_locale,
      )
      .map(({ key }) => key),
  )

  return data_files
    .filter(({ locale }) => locale !== undefined && locale !== base_locale)
    .filter(({ key }) => !known.has(key))
    .map(({ key, file }) =>
      error(
        `No counterpart in content/${base_locale}/${DATA_DIR} or content/${DATA_DIR}/${key}.toml; translations reuse existing data keys`,
        { file },
      ),
    )
}

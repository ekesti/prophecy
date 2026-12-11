import { slug_of } from '#src/content/entry.ts'
import type { FoundFile } from '#src/content/scan.ts'
import { error } from '#src/diagnostics.ts'
import type { Diagnostic } from '#src/diagnostics.ts'

function group_by_locale(
  files: readonly FoundFile[],
): Map<string, FoundFile[]> {
  return Map.groupBy(files, ({ locale }) => locale)
}

function duplicate_slugs(files: readonly FoundFile[]): Diagnostic[] {
  const by_slug = Map.groupBy(files, ({ key }) => slug_of(key))

  return [...by_slug.values()].flatMap(([first, ...rest]) =>
    rest.map(({ file }) =>
      error(`Same URL as ${first?.file ?? ''}; rename one of them`, {
        file,
      }),
    ),
  )
}

function orphan(
  file: FoundFile,
  base_keys: ReadonlySet<string>,
  base_by_slug: ReadonlyMap<string, FoundFile>,
  base: string,
): Diagnostic[] {
  if (base_keys.has(file.key)) return []

  const twin = base_by_slug.get(slug_of(file.key))

  return [
    error(
      twin
        ? `Prefix differs from ${twin.file}; file names must match across locales`
        : `No counterpart in content/${base}; translations reuse the default locale's file names`,
      { file: file.file },
    ),
  ]
}

/**
 * Enforces that an entry is the same path in every locale: no two files
 * share a URL, and every translation has an original in the default locale
 * with the exact same name.
 */
export function check_identity(
  files: readonly FoundFile[],
  base: string,
): Diagnostic[] {
  const by_locale = group_by_locale(files)
  const base_files = by_locale.get(base) ?? []
  const base_keys = new Set(base_files.map(({ key }) => key))
  const base_by_slug = new Map(
    base_files.map((file) => [slug_of(file.key), file]),
  )
  // Without originals every translation would be an orphan; the missing
  // default folder is reported once by the scan instead.
  const translations =
    base_files.length === 0
      ? []
      : files.filter(({ locale }) => locale !== base)

  return [
    ...[...by_locale.values()].flatMap(duplicate_slugs),
    ...translations.flatMap((file) =>
      orphan(file, base_keys, base_by_slug, base),
    ),
  ]
}

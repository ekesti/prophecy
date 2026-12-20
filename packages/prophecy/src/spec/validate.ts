import { error } from '#src/diagnostics.ts'
import type { Diagnostic } from '#src/diagnostics.ts'
import {
  KNOWN_COLLECTION_PRESETS,
  KNOWN_SITE_PRESETS,
} from '#src/spec/schema.ts'
import type {
  CollectionSpec,
  DocsGroupOptions,
  Localized,
  Spec,
} from '#src/spec/schema.ts'

type _Where = Pick<Diagnostic, 'file' | 'path'>

/**
 * Returns the canonical BCP 47 form of a tag, or undefined if invalid.
 */
export function canonical_locale(tag: string): string | undefined {
  try {
    return Intl.getCanonicalLocales(tag)[0]
  } catch {
    return undefined
  }
}

function check_locale(tag: string, where: _Where): Diagnostic[] {
  const canonical = canonical_locale(tag)

  if (canonical === undefined) {
    return [error(`"${tag}" is not a BCP 47 locale`, where)]
  }

  return canonical === tag
    ? []
    : [error(`Write "${tag}" in canonical form "${canonical}"`, where)]
}

function check_locales(spec: Spec, file: string): Diagnostic[] {
  const { locales, default: base } = spec.i18n
  const path = 'i18n.locales'
  const problems = locales.flatMap((tag) =>
    check_locale(tag, { file, path }),
  )
  const duplicates = locales.filter(
    (tag, index) => locales.indexOf(tag) !== index,
  )

  return [
    ...problems,
    ...duplicates.map((tag) =>
      error(`"${tag}" is listed twice`, { file, path }),
    ),
    ...(locales.includes(base)
      ? []
      : [
          error(`The default locale "${base}" must be in i18n.locales`, {
            file,
            path,
          }),
        ]),
  ]
}

function chain_loops(
  fallback: Readonly<Record<string, string>>,
  start: string,
): boolean {
  const seen = new Set<string>()
  let current: string | undefined = start

  while (current !== undefined) {
    if (seen.has(current)) return true
    seen.add(current)
    current = fallback[current]
  }

  return false
}

function check_fallback_pair(
  spec: Spec,
  from: string,
  to: string,
  file: string,
): Diagnostic[] {
  const { locales, default: base, fallback } = spec.i18n
  const where = { file, path: `i18n.fallback.${from}` }
  const unknown = [from, to].filter((tag) => !locales.includes(tag))

  if (unknown.length > 0) {
    return [error(`Unknown locale "${unknown.join('", "')}"`, where)]
  }
  if (from === base) {
    return [error('The default locale has no fallback', where)]
  }

  return chain_loops(fallback, from)
    ? [error(`Fallback from "${from}" loops`, where)]
    : []
}

function check_localized(
  text: Localized | undefined,
  spec: Spec,
  where: _Where,
): Diagnostic[] {
  if (text === undefined || typeof text === 'string') return []

  const { locales, default: base } = spec.i18n
  const unknown = Object.keys(text).filter((tag) => !locales.includes(tag))

  return [
    ...unknown.map((tag) => error(`Unknown locale "${tag}"`, where)),
    ...(base in text
      ? []
      : [error(`Missing the default locale "${base}"`, where)]),
  ]
}

function footer_texts(spec: Spec): [Localized | undefined, string][] {
  const { footer } = spec

  if (!footer) return []

  return [
    [footer.note, 'footer.note'],
    ...footer.groups.flatMap(
      (group, gi): [Localized | undefined, string][] => [
        [group.title, `footer.groups[${gi}].title`],
        ...group.links.map(
          ({ label }, li): [Localized | undefined, string] => [
            label,
            `footer.groups[${gi}].links[${li}].label`,
          ],
        ),
      ],
    ),
  ]
}

function check_texts(spec: Spec, file: string): Diagnostic[] {
  const texts: [Localized | undefined, string][] = [
    [spec.site.title, 'site.title'],
    [spec.site.description, 'site.description'],
    [spec.banner?.text, 'banner.text'],
    ...spec.site.social.map(
      ({ label }, index): [Localized | undefined, string] => [
        label,
        `site.social[${index}].label`,
      ],
    ),
    ...spec.nav.map(({ label }, index): [Localized | undefined, string] => [
      label,
      `nav[${index}].label`,
    ]),
    ...spec.versions.map(
      ({ label }, index): [Localized | undefined, string] => [
        label,
        `versions[${index}].label`,
      ],
    ),
    ...footer_texts(spec),
  ]

  return texts.flatMap(([text, path]) =>
    check_localized(text, spec, { file, path }),
  )
}

function check_site_preset(spec: Spec, file: string): Diagnostic[] {
  const { preset } = spec.site

  if (
    preset === undefined ||
    (KNOWN_SITE_PRESETS as readonly string[]).includes(preset)
  ) {
    return []
  }

  return [
    error(
      `Unknown site preset "${preset}"; expected one of: ${KNOWN_SITE_PRESETS.join(', ')}`,
      { file, path: 'site.preset' },
    ),
  ]
}

/**
 * Where a collection is defined: its file and, if inline, its table.
 */
export interface CollectionSource {
  readonly file: string
  readonly path?: string
}

function sub_path(
  source: CollectionSource | undefined,
  key: string,
): string {
  return source?.path === undefined ? key : `${source.path}.${key}`
}

function check_collection_preset(
  collection: CollectionSpec,
  source: CollectionSource | undefined,
): Diagnostic[] {
  if (
    (KNOWN_COLLECTION_PRESETS as readonly string[]).includes(
      collection.preset,
    )
  ) {
    return []
  }

  return [
    error(
      `Unknown collection preset "${collection.preset}"; expected one of: ${KNOWN_COLLECTION_PRESETS.join(', ')}`,
      { file: source?.file, path: sub_path(source, 'preset') },
    ),
  ]
}

function check_collection_groups(
  collection: CollectionSpec,
  spec: Spec,
  source: CollectionSource | undefined,
): Diagnostic[] {
  const { groups } = collection as {
    readonly groups?: Readonly<Record<string, DocsGroupOptions>>
  }

  if (!groups) return []

  return Object.entries(groups).flatMap(([name, group]) =>
    check_localized(group.title, spec, {
      file: source?.file,
      path: sub_path(source, `groups.${name}.title`),
    }),
  )
}

function check_collections(
  spec: Spec,
  sources: Readonly<Record<string, CollectionSource>>,
): Diagnostic[] {
  return Object.entries(spec.collections).flatMap(([id, collection]) => {
    const source = sources[id]
    const named_like_locale = spec.i18n.locales.includes(id)
      ? [
          error(`Collection "${id}" is named like a locale`, {
            file: source?.file,
            path: source?.path,
          }),
        ]
      : []

    return [
      ...named_like_locale,
      ...check_collection_preset(collection, source),
      ...check_localized(collection.title, spec, {
        file: source?.file,
        path: sub_path(source, 'title'),
      }),
      ...check_collection_groups(collection, spec, source),
    ]
  })
}

function check_nav(spec: Spec, file: string): Diagnostic[] {
  return spec.nav.flatMap(({ to, label }, index) => {
    const target = spec.collections[to.replace(/^\//, '')]
    const labelled = label !== undefined || target?.title !== undefined

    return labelled
      ? []
      : [
          error('Add a label, or point at a collection with a title', {
            file,
            path: `nav[${index}]`,
          }),
        ]
  })
}

function check_versions(spec: Spec, file: string): Diagnostic[] {
  const current = spec.versions.filter((version) => version.current)

  return current.length > 1
    ? [error('Only one version can be current', { file, path: 'versions' })]
    : []
}

/**
 * Checks rules a schema cannot express: locales, fallback chains,
 * translations and names that must agree with each other.
 *
 * @param sources - Where each collection is defined
 */
export function validate_spec(
  spec: Spec,
  file: string,
  sources: Readonly<Record<string, CollectionSource>>,
): Diagnostic[] {
  return [
    ...check_locales(spec, file),
    ...Object.entries(spec.i18n.fallback).flatMap(([from, to]) =>
      check_fallback_pair(spec, from, to, file),
    ),
    ...check_site_preset(spec, file),
    ...check_texts(spec, file),
    ...check_collections(spec, sources),
    ...check_nav(spec, file),
    ...check_versions(spec, file),
  ]
}

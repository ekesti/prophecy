import { resolve as resolve_path } from 'node:path'

import { slug_of } from '#src/content/entry.ts'
import { read_frontmatter } from '#src/content/frontmatter.ts'
import { check_identity } from '#src/content/identity.ts'
import { scan_content } from '#src/content/scan.ts'
import type { FoundFile, MountedSource } from '#src/content/scan.ts'
import { build_tree, check_order } from '#src/content/tree.ts'
import type { NavNode } from '#src/content/tree.ts'
import { check_data_identity } from '#src/data/identity.ts'
import { index_data, read_data_files } from '#src/data/read.ts'
import type { DataStore } from '#src/data/read.ts'
import { scan_data } from '#src/data/scan.ts'
import { format_diagnostic, has_errors } from '#src/diagnostics.ts'
import type { Diagnostic } from '#src/diagnostics.ts'
import { locale_chain } from '#src/i18n.ts'
import { load_spec } from '#src/spec/load.ts'
import type { CollectionSpec, Frontmatter, Spec } from '#src/spec/schema.ts'
import type { CollectionSource } from '#src/spec/validate.ts'

/**
 * One Markdown file in one locale.
 */
export interface Entry {
  readonly locale: string
  /**
   * Path inside the locale folder without `.md`, prefixes kept.
   */
  readonly key: string
  /**
   * URL path segment without locale, prefixes dropped.
   */
  readonly slug: string
  /**
   * Path relative to the site root.
   */
  readonly file: string
  readonly absolute: string
  /**
   * Id of the collection holding the entry, if any.
   */
  readonly collection?: string
  readonly frontmatter: Frontmatter
}

export interface Collection {
  readonly id: string
  readonly spec: CollectionSpec
  readonly source?: CollectionSource
  /**
   * Navigation built from the default locale.
   */
  readonly tree: NavNode
}

export interface Site {
  /**
   * Absolute site root.
   */
  readonly root: string
  readonly spec: Spec
  /**
   * Locale to slug to entry.
   */
  readonly entries: ReadonlyMap<string, ReadonlyMap<string, Entry>>
  readonly collections: readonly Collection[]
  readonly data: DataStore
}

export interface Resolution {
  /**
   * Present whenever the spec is valid, even if content has problems.
   */
  readonly site?: Site
  readonly diagnostics: readonly Diagnostic[]
}

export interface ResolveOptions {
  /**
   * Spec file relative to the root.
   */
  readonly config?: string
  /**
   * Keep entries marked `draft = true`.
   */
  readonly drafts?: boolean
}

function collection_of(spec: Spec, key: string): string | undefined {
  const [first = ''] = key.split('/')

  return key.includes('/') && first in spec.collections ? first : undefined
}

async function read_entries(
  spec: Spec,
  files: readonly FoundFile[],
): Promise<{ entries: Entry[]; diagnostics: Diagnostic[] }> {
  const read = await Promise.all(
    files.map(async (found) => {
      const { frontmatter, diagnostics } = await read_frontmatter(
        found.absolute,
        found.file,
      )
      const entry: Entry = {
        ...found,
        slug: slug_of(found.key),
        collection: collection_of(spec, found.key),
        frontmatter,
      }

      return { entry, diagnostics }
    }),
  )

  return {
    entries: read.map(({ entry }) => entry),
    diagnostics: read.flatMap(({ diagnostics }) => diagnostics),
  }
}

function index_entries(
  spec: Spec,
  entries: readonly Entry[],
): Map<string, Map<string, Entry>> {
  const by_locale = new Map(
    spec.i18n.locales.map((locale) => [locale, new Map<string, Entry>()]),
  )

  for (const entry of entries) {
    const slugs = by_locale.get(entry.locale)

    if (slugs && !slugs.has(entry.slug)) slugs.set(entry.slug, entry)
  }

  return by_locale
}

function build_collections(
  spec: Spec,
  sources: Readonly<Record<string, CollectionSource>>,
  entries: readonly Entry[],
): { collections: Collection[]; diagnostics: Diagnostic[] } {
  const base = entries.filter(({ locale }) => locale === spec.i18n.default)
  const collections = Object.entries(spec.collections).map(
    ([id, collection]): Collection => ({
      id,
      spec: collection,
      source: sources[id],
      tree: build_tree(
        id,
        base
          .filter((entry) => entry.collection === id)
          .map(({ key }) => key),
        collection.order,
      ),
    }),
  )

  return {
    collections,
    diagnostics: collections.flatMap(({ tree, spec: collection, source }) =>
      check_order(tree, collection, source),
    ),
  }
}

function mounted_sources(
  spec: Spec,
  sources: Readonly<Record<string, CollectionSource>>,
): MountedSource[] {
  return Object.entries(spec.collections).flatMap(([id, collection]) =>
    collection.source
      ? [{ id, source: collection.source, origin: sources[id] }]
      : [],
  )
}

/**
 * Resolves a site: loads its spec, reads every entry's frontmatter,
 * enforces cross-locale identity and builds ordered collections.
 */
export async function resolve_site(
  dir: string,
  options: ResolveOptions = {},
): Promise<Resolution> {
  const root = resolve_path(dir)
  const loaded = await load_spec(root, options.config)
  const { spec, sources } = loaded

  if (!spec) return { diagnostics: loaded.diagnostics }

  const mounted = mounted_sources(spec, sources)
  const [scan, data_scan] = await Promise.all([
    scan_content(root, spec.i18n.locales, spec.i18n.default, mounted),
    scan_data(root, spec.i18n.locales),
  ])
  const [read, read_data] = await Promise.all([
    read_entries(spec, scan.files),
    read_data_files(data_scan.files),
  ])
  const kept = read.entries.filter(
    (entry) => options.drafts === true || !entry.frontmatter.draft,
  )
  const built = build_collections(spec, sources, kept)

  return {
    site: {
      root,
      spec,
      entries: index_entries(spec, kept),
      collections: built.collections,
      data: index_data(spec.i18n.locales, read_data.files),
    },
    diagnostics: [
      ...scan.diagnostics,
      ...read.diagnostics,
      ...check_identity(scan.files, spec.i18n.default),
      ...built.diagnostics,
      ...data_scan.diagnostics,
      ...read_data.diagnostics,
      ...check_data_identity(data_scan.files, spec.i18n.default),
    ],
  }
}

export interface Found {
  readonly entry: Entry
  /**
   * True when the entry comes from another locale in the chain.
   */
  readonly fallback: boolean
}

/**
 * Finds the entry shown at a slug in a locale, following fallbacks.
 */
export function find_entry(
  site: Site,
  locale: string,
  slug: string,
): Found | undefined {
  const entry = locale_chain(site.spec, locale)
    .map((tag) => site.entries.get(tag)?.get(slug))
    .find((candidate) => candidate !== undefined)

  return entry && { entry, fallback: entry.locale !== locale }
}

export interface Coverage {
  readonly locale: string
  readonly translated: number
  readonly total: number
  /**
   * Slugs present in the default locale but not in this one.
   */
  readonly missing: readonly string[]
}

/**
 * Translation progress of every non-default locale.
 */
export function coverage(site: Site): Coverage[] {
  const { locales, default: base } = site.spec.i18n
  const originals = [...(site.entries.get(base)?.keys() ?? [])].toSorted()

  return locales
    .filter((locale) => locale !== base)
    .map((locale) => {
      const own = site.entries.get(locale)
      const missing = originals.filter((slug) => !own?.has(slug))

      return {
        locale,
        translated: originals.length - missing.length,
        total: originals.length,
        missing,
      }
    })
}

/**
 * Resolves a site for a build: prints warnings and throws on errors, so a
 * site that fails `prophecy check` never builds.
 */
export async function load_site(
  dir: string,
  options: ResolveOptions = {},
): Promise<Site> {
  const { site, diagnostics } = await resolve_site(dir, options)

  for (const diagnostic of diagnostics) {
    console.warn(format_diagnostic(diagnostic))
  }
  if (!site || has_errors(diagnostics)) {
    throw new Error('The site has errors; run `prophecy check` for details')
  }

  return site
}

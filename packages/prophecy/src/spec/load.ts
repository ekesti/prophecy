import { readdir, readFile } from 'node:fs/promises'
import { join, relative } from 'node:path'

import { parse as parse_toml, TomlError } from 'smol-toml'
import type { z } from 'zod'

import { error } from '#src/diagnostics.ts'
import type { Diagnostic } from '#src/diagnostics.ts'
import {
  collection_schema,
  SPEC_FORMAT,
  spec_schema,
} from '#src/spec/schema.ts'
import type { CollectionSpec, RawSpec, Spec } from '#src/spec/schema.ts'
import { validate_spec } from '#src/spec/validate.ts'
import type { CollectionSource } from '#src/spec/validate.ts'

export interface LoadedSpec {
  /**
   * Present only when the spec has no errors.
   */
  readonly spec?: Spec
  /**
   * Where each collection is defined.
   */
  readonly sources: Readonly<Record<string, CollectionSource>>
  readonly diagnostics: readonly Diagnostic[]
}

type _Parsed<T> =
  | { ok: true; value: T }
  | { ok: false; diagnostics: Diagnostic[] }

const ID = /^[a-z0-9](?:[a-z0-9-]*[a-z0-9])?$/

function format_path(path: readonly PropertyKey[]): string | undefined {
  if (path.length === 0) return undefined

  return path
    .map((key, index) => {
      if (typeof key === 'number') return `[${key}]`
      return index === 0 ? String(key) : `.${String(key)}`
    })
    .join('')
}

function schema_issues(
  issues: readonly z.core.$ZodIssue[],
  file: string,
  prefix?: string,
): Diagnostic[] {
  return issues.map((issue) => {
    const path = format_path(issue.path)
    const full = [prefix, path].filter(Boolean).join('.')

    return error(issue.message, { file, path: full || undefined })
  })
}

async function read_toml(
  absolute: string,
  file: string,
): Promise<_Parsed<Record<string, unknown>>> {
  let text: string

  try {
    text = await readFile(absolute, 'utf8')
  } catch {
    return { ok: false, diagnostics: [error('File not found', { file })] }
  }

  try {
    return { ok: true, value: parse_toml(text) }
  } catch (reason) {
    if (!(reason instanceof TomlError)) throw reason
    return { ok: false, diagnostics: [error(reason.message, { file })] }
  }
}

function check_format(
  raw: Record<string, unknown>,
  file: string,
): Diagnostic[] {
  const { prophecy: format } = raw
  const where = { file, path: 'prophecy' }

  if (format === undefined) {
    return [
      error(`Declare the spec format: prophecy = ${SPEC_FORMAT}`, where),
    ]
  }

  return typeof format === 'number' && format > SPEC_FORMAT
    ? [
        error(
          `Spec format ${format} is newer than this release reads (${SPEC_FORMAT}); update @ekesti/prophecy`,
          where,
        ),
      ]
    : []
}

async function read_root(
  root: string,
  config: string,
): Promise<_Parsed<RawSpec>> {
  const file = config
  const raw = await read_toml(join(root, config), file)

  if (!raw.ok) return raw

  const format = check_format(raw.value, file)

  if (format.length > 0) return { ok: false, diagnostics: format }

  const parsed = spec_schema.safeParse(raw.value)

  return parsed.success
    ? { ok: true, value: parsed.data }
    : { ok: false, diagnostics: schema_issues(parsed.error.issues, file) }
}

async function collection_files(content: string): Promise<string[]> {
  try {
    const names = await readdir(content)

    return names
      .filter((name) => !name.startsWith('_') && name.endsWith('.toml'))
      .toSorted()
  } catch {
    return []
  }
}

async function read_collection(
  root: string,
  content: string,
  name: string,
): Promise<_Parsed<[string, CollectionSpec]>> {
  const absolute = join(content, name)
  const file = relative(root, absolute)
  const id = name.slice(0, -'.toml'.length)

  if (!ID.test(id)) {
    return {
      ok: false,
      diagnostics: [
        error(
          'Name collection files with lowercase letters, digits and inner hyphens',
          { file },
        ),
      ],
    }
  }

  const raw = await read_toml(absolute, file)

  if (!raw.ok) return raw

  const parsed = collection_schema.safeParse(raw.value)

  return parsed.success
    ? { ok: true, value: [id, parsed.data] }
    : { ok: false, diagnostics: schema_issues(parsed.error.issues, file) }
}

interface _Collections {
  readonly collections: Record<string, CollectionSpec>
  readonly sources: Record<string, CollectionSource>
  readonly diagnostics: Diagnostic[]
}

function inline_collections(raw: RawSpec, config: string): _Collections {
  const sources = Object.fromEntries(
    Object.keys(raw.collections).map((id): [string, CollectionSource] => [
      id,
      { file: config, path: `collections.${id}` },
    ]),
  )

  return { collections: { ...raw.collections }, sources, diagnostics: [] }
}

function merge_collection(
  merged: _Collections,
  result: _Parsed<[string, CollectionSpec]>,
  file: string,
): void {
  if (!result.ok) {
    merged.diagnostics.push(...result.diagnostics)
    return
  }

  const [id, collection] = result.value
  const existing = merged.sources[id]

  if (existing) {
    merged.diagnostics.push(
      error(`Collection "${id}" is also defined in ${existing.file}`, {
        file,
      }),
    )
    return
  }

  merged.collections[id] = collection
  merged.sources[id] = { file }
}

async function gather_collections(
  root: string,
  config: string,
  raw: RawSpec,
): Promise<_Collections> {
  const content = join(root, 'content')
  const names = await collection_files(content)
  const results = await Promise.all(
    names.map((name) => read_collection(root, content, name)),
  )
  const merged = inline_collections(raw, config)

  results.forEach((result, index) => {
    merge_collection(
      merged,
      result,
      relative(root, join(content, names[index] ?? '')),
    )
  })

  return merged
}

function settle(raw: RawSpec, collections: _Collections): Spec {
  const { i18n } = raw

  return {
    ...raw,
    i18n: { ...i18n, locales: i18n.locales ?? [i18n.default] },
    collections: collections.collections,
  }
}

/**
 * Reads `prophecy.toml` and every `content/<id>.toml`, then checks the
 * rules that tie them together. The spec is returned only when valid.
 */
export async function load_spec(
  root: string,
  config = 'prophecy.toml',
): Promise<LoadedSpec> {
  const raw = await read_root(root, config)

  if (!raw.ok) return { sources: {}, diagnostics: raw.diagnostics }

  const collections = await gather_collections(root, config, raw.value)
  const spec = settle(raw.value, collections)
  const diagnostics = [
    ...collections.diagnostics,
    ...validate_spec(spec, config, collections.sources),
  ]

  const { sources } = collections

  return diagnostics.length > 0
    ? { sources, diagnostics }
    : { spec, sources, diagnostics }
}

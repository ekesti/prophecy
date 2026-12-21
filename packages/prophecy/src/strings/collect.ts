import { readdir, readFile } from 'node:fs/promises'
import { join, relative } from 'node:path'
import { fileURLToPath } from 'node:url'

import type { DataFile, DataRecord } from '#src/data/read'
import { error, warn } from '#src/diagnostics'
import type { Diagnostic } from '#src/diagnostics'
import { is_docs_site } from '#src/docs/nav'
import { APP_DIR } from '#src/engine/workspace'
import { resolve_site } from '#src/resolve'
import type { Site } from '#src/resolve'
import { extract_placeholders } from '#src/strings/define'

/**
 * One string or `{param}` template discovered from a `strings(...)` call in
 * source code.
 */
export interface DeclaredString {
  /**
   * Dotted key matching `content/<locale>/_strings.toml` (e.g.
   * `'stars.count'`).
   */
  readonly key: string
  readonly defaultValue: string
  readonly placeholders: readonly string[]
  /**
   * Source file relative to the site root.
   */
  readonly file: string
}

export interface StringCoverage {
  readonly locale: string
  readonly translated: number
  readonly total: number
  readonly missing: readonly string[]
}

type _Token =
  | { readonly kind: 'ident'; readonly value: string }
  | { readonly kind: 'string'; readonly value: string }
  | { readonly kind: 'punct'; readonly value: string }
  | { readonly kind: 'other' }

const SCRIPT_TAG = /<script\b[^>]*>([\s\S]*?)<\/script>/gi
const SOURCE_EXT = /\.(?:svelte|ts|mts|js|mjs)$/
const QUOTES = new Set(["'", '"', '`'])
const PUNCT = new Set(['(', ')', '{', '}', ':', ',', '.'])
const ESCAPES: Readonly<Record<string, string>> = {
  'n': '\n',
  'r': '\r',
  't': '\t',
  '\\': '\\',
  "'": "'",
  '"': '"',
  '`': '`',
}

function is_ident_start(ch: string): boolean {
  return /^[a-zA-Z_$]$/.test(ch)
}

function is_ident_part(ch: string): boolean {
  return /^[a-zA-Z0-9_$]$/.test(ch)
}

function decode_braced_unicode(
  src: string,
  index: number,
): [string, number] | undefined {
  const close = src.indexOf('}', index + 2)

  if (close <= index + 2) return undefined
  const code = Number.parseInt(src.slice(index + 2, close), 16)

  return Number.isNaN(code)
    ? undefined
    : [String.fromCodePoint(code), close + 1]
}

function decode_hex4(
  src: string,
  index: number,
): [string, number] | undefined {
  const hex = src.slice(index + 1, index + 5)
  const code = Number.parseInt(hex, 16)

  return hex.length === 4 && !Number.isNaN(code)
    ? [String.fromCharCode(code), index + 5]
    : undefined
}

function decode_unicode(
  src: string,
  index: number,
): [string, number] | undefined {
  return src[index + 1] === '{'
    ? decode_braced_unicode(src, index)
    : decode_hex4(src, index)
}

function decode_escape(src: string, index: number): [string, number] {
  const ch = src[index] ?? ''
  const unicode = ch === 'u' ? decode_unicode(src, index) : undefined

  return unicode ?? [ESCAPES[ch] ?? ch, index + 1]
}

function is_template_interp(
  src: string,
  index: number,
  quote: string,
): boolean {
  return quote === '`' && src[index] === '$' && src[index + 1] === '{'
}

function read_char(src: string, index: number): [string, number] {
  const ch = src[index] ?? ''

  return ch === '\\' ? decode_escape(src, index + 1) : [ch, index + 1]
}

function read_string(
  src: string,
  start: number,
  quote: string,
): [_Token, number] {
  let out = ''
  let i = start + 1

  while (i < src.length) {
    if (src[i] === quote) return [{ kind: 'string', value: out }, i + 1]
    if (is_template_interp(src, i, quote)) return [{ kind: 'other' }, i + 2]
    const [decoded, next] = read_char(src, i)

    out += decoded
    i = next
  }

  return [{ kind: 'other' }, i]
}

function skip_comment(src: string, index: number): number {
  const next = src[index + 1]

  if (next === '/') {
    const nl = src.indexOf('\n', index + 2)

    return nl === -1 ? src.length : nl + 1
  }
  if (next === '*') {
    const end = src.indexOf('*/', index + 2)

    return end === -1 ? src.length : end + 2
  }
  return index
}

function read_ident(src: string, start: number): [_Token, number] {
  let end = start + 1

  while (end < src.length && is_ident_part(src[end] ?? '')) end += 1
  return [{ kind: 'ident', value: src.slice(start, end) }, end]
}

function read_code_token(
  src: string,
  i: number,
  ch: string,
): [_Token, number] {
  if (QUOTES.has(ch)) return read_string(src, i, ch)
  if (is_ident_start(ch)) return read_ident(src, i)
  if (PUNCT.has(ch)) return [{ kind: 'punct', value: ch }, i + 1]
  return [{ kind: 'other' }, i + 1]
}

function next_token(src: string, i: number): [_Token | undefined, number] {
  const ch = src[i] ?? ''

  if (ch === '/') {
    const skipped = skip_comment(src, i)

    if (skipped !== i) return [undefined, skipped]
  }
  return read_code_token(src, i, ch)
}

function tokenize(src: string): _Token[] {
  const tokens: _Token[] = []
  let i = 0

  while (i < src.length) {
    if ((src[i] ?? '') <= ' ') {
      i += 1
      continue
    }
    const [token, next] = next_token(src, i)

    if (token) tokens.push(token)
    i = next
  }

  return tokens
}

function is_punct(token: _Token | undefined, value: string): boolean {
  return token?.kind === 'punct' && token.value === value
}

function token_key(token: _Token | undefined): string | undefined {
  if (token?.kind === 'ident' || token?.kind === 'string') {
    return token.value
  }
  return undefined
}

function parse_value(
  tokens: readonly _Token[],
  index: number,
  path: readonly string[],
  file: string,
  out: DeclaredString[],
): number | undefined {
  const val = tokens[index]

  if (val?.kind === 'string') {
    out.push({
      key: path.join('.'),
      defaultValue: val.value,
      placeholders: extract_placeholders(val.value),
      file,
    })
    return index + 1
  }
  if (is_punct(val, '{')) {
    return parse_object(tokens, index + 1, path, file, out)
  }
  return undefined
}

function parse_property(
  tokens: readonly _Token[],
  index: number,
  prefix: readonly string[],
  file: string,
  out: DeclaredString[],
): number | undefined {
  const name = token_key(tokens[index])

  if (!name || !is_punct(tokens[index + 1], ':')) return undefined
  return parse_value(tokens, index + 2, [...prefix, name], file, out)
}

function advance_punct(
  tokens: readonly _Token[],
  index: number,
  punct: string,
): number {
  return is_punct(tokens[index], punct) ? index + 1 : index
}

function parse_object(
  tokens: readonly _Token[],
  start: number,
  prefix: readonly string[],
  file: string,
  out: DeclaredString[],
): number {
  let i = start

  while (i < tokens.length && !is_punct(tokens[i], '}')) {
    const next = parse_property(tokens, i, prefix, file, out)

    if (next === undefined) return i
    i = advance_punct(tokens, next, ',')
  }

  return advance_punct(tokens, i, '}')
}

function is_namespaced_call(
  tokens: readonly _Token[],
  open: number,
): boolean {
  return (
    tokens[open]?.kind === 'string' &&
    is_punct(tokens[open + 1], ',') &&
    is_punct(tokens[open + 2], '{')
  )
}

function parse_call(
  tokens: readonly _Token[],
  open: number,
  file: string,
  out: DeclaredString[],
): number {
  if (is_namespaced_call(tokens, open)) {
    const first = tokens[open] as {
      readonly kind: 'string'
      readonly value: string
    }
    const prefix = first.value.split('.').filter(Boolean)

    return parse_object(tokens, open + 3, prefix, file, out)
  }
  if (is_punct(tokens[open], '{')) {
    return parse_object(tokens, open + 1, [], file, out)
  }
  return open
}

function scripts_of(source: string, file: string): string[] {
  if (!file.endsWith('.svelte')) return [source]
  const scripts = [...source.matchAll(SCRIPT_TAG)].map(
    ([, body = '']) => body,
  )

  return scripts.length > 0 ? scripts : [source]
}

function is_member_or_decl(prev: _Token | undefined): boolean {
  return (
    is_punct(prev, '.') ||
    (prev?.kind === 'ident' && prev.value === 'function')
  )
}

function is_strings_call(
  tokens: readonly _Token[],
  index: number,
): boolean {
  const token = tokens[index]

  return (
    token?.kind === 'ident' &&
    token.value === 'strings' &&
    !is_member_or_decl(tokens[index - 1]) &&
    is_punct(tokens[index + 1], '(')
  )
}

function collect_from_script(
  script: string,
  file: string,
  out: DeclaredString[],
): void {
  const tokens = tokenize(script)

  for (let i = 0; i < tokens.length; i += 1) {
    if (is_strings_call(tokens, i)) i = parse_call(tokens, i + 2, file, out)
  }
}

/**
 * Statically extracts all `strings(...)` declarations from a `.ts`, `.js`,
 * or `.svelte` source file.
 */
export function extract_strings_from_source(
  source: string,
  file: string,
): DeclaredString[] {
  if (!source.includes('strings')) return []

  const out: DeclaredString[] = []

  for (const script of scripts_of(source, file)) {
    collect_from_script(script, file, out)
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

async function collect_from_files(
  files: readonly { readonly absolute: string; readonly label: string }[],
): Promise<DeclaredString[]> {
  const found = await Promise.all(
    files.map(async ({ absolute, label }) => {
      const text = await readFile(absolute, 'utf8')

      return extract_strings_from_source(text, label)
    }),
  )

  return found.flat()
}

export interface CollectStringsOptions {
  /**
   * Explicitly include or omit built-in `docs.*` strings. When omitted,
   * automatically enabled only if the site uses the docs preset.
   */
  readonly include_docs?: boolean
}

const DOCS_STRINGS_PATH = fileURLToPath(
  new URL(
    import.meta.url.endsWith('.ts')
      ? '../docs/strings.ts'
      : '../docs/strings.js',
    import.meta.url,
  ),
)

async function site_uses_docs(
  root: string,
  options?: CollectStringsOptions,
): Promise<boolean> {
  if (options?.include_docs !== undefined) return options.include_docs
  const { site } = await resolve_site(root)

  return site ? is_docs_site(site) : false
}

/**
 * Scans `src/` inside a site root together with any non-overridden files
 * from Prophecy's built-in app shell (and built-in docs strings when the
 * site uses the docs preset), collecting every co-located `strings(...)`
 * declaration.
 */
export async function collect_site_strings(
  root: string,
  src_dir = 'src',
  options?: CollectStringsOptions,
): Promise<DeclaredString[]> {
  const src_root = join(root, src_dir)
  const [site_files, app_files, include_docs] = await Promise.all([
    list_sources(src_root),
    list_sources(APP_DIR),
    site_uses_docs(root, options),
  ])
  const overridden = new Set(
    site_files.map((file) => relative(src_root, file)),
  )
  const docs_files = include_docs
    ? [
        {
          absolute: DOCS_STRINGS_PATH,
          label: '@ekesti/prophecy/docs/strings.ts',
        },
      ]
    : []
  const active = [
    ...site_files.map((absolute) => ({
      absolute,
      label: relative(root, absolute),
    })),
    ...app_files
      .filter((file) => !overridden.has(relative(APP_DIR, file)))
      .map((absolute) => ({
        absolute,
        label: `@ekesti/prophecy/app/${relative(APP_DIR, absolute)}`,
      })),
    ...docs_files,
  ]
  const found = await collect_from_files(active)

  return found.toSorted((a, b) => a.key.localeCompare(b.key))
}

function is_plain_table(value: unknown): value is DataRecord {
  return (
    typeof value === 'object' && value !== null && !Array.isArray(value)
  )
}

function flatten_strings(
  table: DataRecord,
  prefix: readonly string[] = [],
): [string, string][] {
  const out: [string, string][] = []

  for (const [key, value] of Object.entries(table)) {
    const path = [...prefix, key]

    if (typeof value === 'string') {
      out.push([path.join('.'), value])
    } else if (is_plain_table(value)) {
      out.push(...flatten_strings(value, path))
    }
  }

  return out
}

function check_duplicates(declared: readonly DeclaredString[]): {
  by_key: Map<string, DeclaredString>
  diagnostics: Diagnostic[]
} {
  const by_key = new Map<string, DeclaredString>()
  const diagnostics: Diagnostic[] = []

  for (const item of declared) {
    const existing = by_key.get(item.key)

    if (existing) {
      diagnostics.push(
        error(
          `Duplicate string key "${item.key}" (also declared in ${existing.file})`,
          { file: item.file, path: item.key },
        ),
      )
    } else {
      by_key.set(item.key, item)
    }
  }

  return { by_key, diagnostics }
}

function format_placeholders(names: readonly string[]): string {
  return names.length === 0 ? 'none' : names.map((p) => `{${p}}`).join(', ')
}

function check_entry(
  file: string,
  key: string,
  value: string,
  spec: DeclaredString | undefined,
): Diagnostic | undefined {
  if (!spec) return warn(`Unused string key "${key}"`, { file, path: key })

  const actual = extract_placeholders(value)

  if (actual.join(',') === spec.placeholders.join(',')) return undefined

  return error(
    `Placeholder mismatch for "${key}": expected ${format_placeholders(spec.placeholders)}, got ${format_placeholders(actual)}`,
    { file, path: key },
  )
}

function check_translation_file(
  file: DataFile,
  by_key: ReadonlyMap<string, DeclaredString>,
): Diagnostic[] {
  return flatten_strings(file.value)
    .map(([key, value]) =>
      check_entry(file.file, key, value, by_key.get(key)),
    )
    .filter((item): item is Diagnostic => item !== undefined)
}

/**
 * Validates collected `strings(...)` declarations against each other
 * (duplicate keys) and against `content/<locale>/_strings.toml` files
 * (placeholder mismatches and unused translation keys).
 */
export function check_strings(
  site: Site,
  declared: readonly DeclaredString[],
): Diagnostic[] {
  const { by_key, diagnostics } = check_duplicates(declared)

  if (by_key.size === 0) return diagnostics

  const files = [
    ...(site.data.base_strings ? [site.data.base_strings] : []),
    ...site.data.strings.values(),
  ]

  return [
    ...diagnostics,
    ...files.flatMap((file) => check_translation_file(file, by_key)),
  ]
}

/**
 * Translation progress of `content/<locale>/_strings.toml` against all
 * collected `strings(...)` declarations.
 */
export function string_coverage(
  site: Site,
  declared: readonly DeclaredString[],
): StringCoverage[] {
  const keys = [...new Set(declared.map(({ key }) => key))].toSorted()

  if (keys.length === 0) return []

  const { locales, default: base } = site.spec.i18n

  return locales
    .filter((locale) => locale !== base)
    .map((locale) => {
      const file = site.data.strings.get(locale)
      const present = new Set(
        file ? flatten_strings(file.value).map(([key]) => key) : [],
      )
      const missing = keys.filter((key) => !present.has(key))

      return {
        locale,
        translated: keys.length - missing.length,
        total: keys.length,
        missing,
      }
    })
}

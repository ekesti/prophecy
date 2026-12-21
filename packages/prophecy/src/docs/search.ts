import { readFile } from 'node:fs/promises'

import { parseMarkdown } from 'comark'
import type { MarkdownDocument } from 'comark'
import toml from 'comark-toml'

import {
  github_heading_ids,
  is_breadcrumb_paragraph,
} from '#src/docs/markdown'
import {
  build_docs_page_meta,
  docs_collection_options,
  humanize_slug,
  is_docs_entry,
} from '#src/docs/nav'
import { create_search_index } from '#src/docs/search-client'
import type {
  SearchIndex,
  SearchRecord,
  SearchSection,
} from '#src/docs/search-client'
import { localize, path_of } from '#src/i18n'
import { find_entry } from '#src/resolve'
import type { Collection, Entry, Site } from '#src/resolve'

type _Node = MarkdownDocument['nodes'][number]
type _Element = [string, Record<string, unknown>, ..._Node[]]

const SECTION_HEADINGS = new Set(['h2', 'h3', 'h4'])
const INLINE_TAGS = new Set([
  'a',
  'abbr',
  'b',
  'code',
  'del',
  'em',
  'i',
  'kbd',
  'mark',
  'q',
  's',
  'small',
  'span',
  'strong',
  'sub',
  'sup',
  'u',
  'var',
])
const MAX_CODE_IDENTIFIERS = 64
const BLOCK_COMMENT_RE = /\/\*[\s\S]*?\*\/|<!--[\s\S]*?-->/g
const LINE_COMMENT_RE = /(?:^|[ \t])(?:\/\/|#).*$/gm
const CODE_SYMBOL_RE =
  /--[a-z][a-z0-9-]*|[a-z_][a-z0-9_-]*(?:\.[a-z0-9_-]+)+|[a-z_][a-z0-9_-]{2,}/gi
const CODE_NOISE = new Set([
  'array',
  'async',
  'await',
  'boolean',
  'break',
  'case',
  'catch',
  'class',
  'const',
  'continue',
  'default',
  'echo',
  'else',
  'enum',
  'export',
  'extends',
  'false',
  'finally',
  'from',
  'func',
  'function',
  'impl',
  'implements',
  'import',
  'instanceof',
  'interface',
  'let',
  'match',
  'mod',
  'mut',
  'new',
  'null',
  'number',
  'object',
  'package',
  'private',
  'protected',
  'pub',
  'public',
  'readonly',
  'return',
  'self',
  'static',
  'string',
  'struct',
  'super',
  'switch',
  'this',
  'throw',
  'trait',
  'true',
  'try',
  'type',
  'typeof',
  'undefined',
  'use',
  'var',
  'void',
  'while',
])

function is_element(node: _Node | undefined): node is _Element {
  return (
    Array.isArray(node) &&
    typeof node[0] === 'string' &&
    typeof node[1] === 'object' &&
    node[1] !== null &&
    !Array.isArray(node[1])
  )
}

function is_inline_node(node: _Node): boolean {
  if (typeof node === 'string') return true
  return is_element(node) && INLINE_TAGS.has(node[0])
}

function needs_gap(
  out: string,
  prev_inline: boolean,
  inline: boolean,
): boolean {
  if (!out) return false
  return !(prev_inline && inline)
}

function join_children(children: readonly _Node[]): string {
  let out = ''
  let prev_inline = false

  for (const child of children) {
    const text = plain_text(child)

    if (!text) continue
    const inline = is_inline_node(child)

    if (needs_gap(out, prev_inline, inline)) out += ' '
    out += text
    prev_inline = inline
  }

  return out
}

function plain_text(node: _Node): string {
  if (typeof node === 'string') return node
  if (!is_element(node) || node[0] === 'pre') return ''
  if (node[0] === 'br') return ' '
  return join_children(node.slice(2) as _Node[])
}

function raw_text(node: _Node): string {
  if (typeof node === 'string') return node
  if (!is_element(node)) return ''
  return (node.slice(2) as _Node[]).map(raw_text).join('')
}

function is_code_element(el: _Element): boolean {
  return el[0] === 'pre' || el[0] === 'code'
}

function is_searchable_code_host(node: _Node): node is _Element {
  return is_element(node) && node[0] !== 'lineform'
}

function collect_code_sources(node: _Node, out: string[]): void {
  if (!is_searchable_code_host(node)) return
  if (is_code_element(node)) {
    const text = raw_text(node)

    if (text) out.push(text)
    return
  }
  for (const child of node.slice(2) as _Node[]) {
    collect_code_sources(child, out)
  }
}

function strip_code_comments(source: string): string {
  return source.replace(BLOCK_COMMENT_RE, ' ').replace(LINE_COMMENT_RE, '')
}

function extract_code_identifiers(source: string): string[] {
  const cleaned = strip_code_comments(source)
  const out: string[] = []

  for (const [symbol] of cleaned.matchAll(CODE_SYMBOL_RE)) {
    const lower = symbol.toLowerCase()

    if (CODE_NOISE.has(lower)) continue
    out.push(symbol)
  }
  return out
}

function dedupe_code_symbols(symbols: readonly string[]): string {
  const seen = new Set<string>()
  const unique: string[] = []

  for (const symbol of symbols) {
    const key = symbol.toLowerCase()

    if (seen.has(key)) continue
    seen.add(key)
    unique.push(symbol)
    if (unique.length >= MAX_CODE_IDENTIFIERS) break
  }
  return unique.join(' ')
}

function collapse_ws(text: string): string {
  return text.replace(/\s+/g, ' ').trim()
}

interface _MutableSection {
  readonly id: string
  readonly heading: string
  readonly parts: string[]
  readonly code_parts: string[]
}

function finalize_section(section: _MutableSection): SearchSection {
  const code = dedupe_code_symbols(section.code_parts)

  return {
    id: section.id,
    heading: section.heading,
    text: collapse_ws(section.parts.join(' ')),
    ...(code ? { code } : {}),
  }
}

function heading_id(el: _Element): string {
  const [, attrs] = el

  return typeof attrs.id === 'string' ? attrs.id : ''
}

function is_h1(node: _Node): boolean {
  return is_element(node) && node[0] === 'h1'
}

function is_heading(node: _Node): node is _Element {
  return is_element(node) && SECTION_HEADINGS.has(node[0])
}

function append_code_symbols(section: _MutableSection, node: _Node): void {
  const sources: string[] = []

  collect_code_sources(node, sources)
  for (const source of sources) {
    section.code_parts.push(...extract_code_identifiers(source))
  }
}

function append_node_to_sections(
  sections: _MutableSection[],
  node: _Node,
): void {
  if (is_h1(node)) return
  if (is_heading(node)) {
    sections.push({
      id: heading_id(node),
      heading: collapse_ws(plain_text(node)),
      parts: [],
      code_parts: [],
    })
    return
  }
  const current = sections.at(-1)

  if (!current) return
  const text = collapse_ws(plain_text(node))

  if (text) current.parts.push(text)
  append_code_symbols(current, node)
}

function has_section_content(section: SearchSection): boolean {
  return (
    section.heading.length > 0 ||
    section.text.length > 0 ||
    (section.code?.length ?? 0) > 0
  )
}

function extract_sections(nodes: readonly _Node[]): SearchSection[] {
  const sections: _MutableSection[] = [
    { id: '', heading: '', parts: [], code_parts: [] },
  ]
  const skip_first =
    nodes.length > 1 && is_h1(nodes[1]) && is_breadcrumb_paragraph(nodes[0])

  for (const node of skip_first ? nodes.slice(1) : nodes) {
    append_node_to_sections(sections, node)
  }

  return sections.map(finalize_section).filter(has_section_content)
}

function collection_of(site: Site, entry: Entry): Collection | undefined {
  return entry.collection
    ? site.collections.find(({ id }) => id === entry.collection)
    : undefined
}

function collection_label(
  site: Site,
  collection: Collection | undefined,
  locale: string,
): string | undefined {
  if (!collection) return undefined
  return collection.spec.title
    ? localize(site.spec, collection.spec.title, locale)
    : humanize_slug(collection.id)
}

function is_searchable(site: Site, entry: Entry): boolean {
  if (!is_docs_entry(site, entry)) return false
  const collection = collection_of(site, entry)

  return docs_collection_options(collection).search
}

function record_optional_meta(
  site: Site,
  entry: Entry,
  locale: string,
): Pick<SearchRecord, 'description' | 'collection' | 'collectionTitle'> {
  const collection = collection_of(site, entry)
  const collectionTitle = collection_label(site, collection, locale)
  const { description } = entry.frontmatter

  return {
    ...(description ? { description } : {}),
    ...(collection ? { collection: collection.id } : {}),
    ...(collectionTitle ? { collectionTitle } : {}),
  }
}

function record_title(entry: Entry): string {
  const fallback = entry.slug.split('/').at(-1) ?? entry.slug

  return entry.frontmatter.title ?? humanize_slug(fallback)
}

async function build_record(
  site: Site,
  locale: string,
  base_entry: Entry,
): Promise<SearchRecord | undefined> {
  const found = find_entry(site, locale, base_entry.slug)

  if (!found) return undefined
  const { entry } = found
  const raw = await readFile(entry.absolute, 'utf8')
  const doc = await parseMarkdown(raw, {
    autoClose: false,
    headingIds: false,
    plugins: [toml(), github_heading_ids()],
  })
  const meta = build_docs_page_meta(site, entry, locale)

  return {
    slug: entry.slug,
    href: path_of(site.spec, locale, entry.slug),
    title: record_title(entry),
    ...record_optional_meta(site, entry, locale),
    breadcrumbs: meta.breadcrumbs.slice(0, -1).map((crumb) => crumb.title),
    sections: extract_sections(doc.nodes),
  }
}

/**
 * Builds the pre-indexed v2 `SearchIndex` (`{ version: 2, records, postings
 * }`) for all searchable docs entries in `site` for a single `locale`.
 */
export async function build_search_index(
  site: Site,
  locale: string,
): Promise<SearchIndex> {
  const base_entries = [
    ...(site.entries.get(site.spec.i18n.default)?.values() ?? []),
  ]
    .filter((entry) => is_searchable(site, entry))
    .toSorted((a, b) => a.slug.localeCompare(b.slug))
  const records = await Promise.all(
    base_entries.map((entry) => build_record(site, locale, entry)),
  )

  return create_search_index(
    records.filter(
      (record): record is SearchRecord => record !== undefined,
    ),
  )
}

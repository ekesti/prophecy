import { posix } from 'node:path'

import { defineComarkPlugin, parseMarkdown } from 'comark'
import type { MarkdownDocument } from 'comark'
import externalLinks from 'comark/plugins/external-links'
import titleDescription from 'comark/plugins/title-description'
import tocPlugin from 'comark/plugins/toc'
import type { TocLink } from 'comark/plugins/toc'
import { kindName, splitLines, TokenKind } from 'limn-hl'
import type { Token } from 'limn-hl'
import { all } from 'limn-hl/lang'

import { slug_of } from '#src/content/entry.ts'
import { render_mermaid_svg } from '#src/docs/mermaid.ts'
import { path_of } from '#src/i18n.ts'
import type { I18nSpec } from '#src/i18n.ts'
import toml from '#toml'

export interface TocItem {
  readonly id: string
  readonly text: string
  readonly depth: number
  readonly children?: readonly TocItem[]
}

export interface RepoLinkConfig {
  readonly url: string
  readonly branch: string
  readonly dir: string
}

export interface ParseDocOptions {
  /**
   * Entry key used to resolve relative `.md` links (e.g.
   * `docs/quickstart`).
   */
  readonly key: string
  readonly locale: string
  readonly i18n: I18nSpec
  /**
   * Collection id containing this entry, used to detect links escaping a
   * mounted collection root into the surrounding repository.
   */
  readonly collection?: string
  /**
   * True when `collection` is mounted from an external `source` directory;
   * false for in-tree collections whose sibling collections live under the
   * same content root.
   */
  readonly mounted?: boolean
  /**
   * Entry file path relative to the collection source or site root.
   */
  readonly file?: string
  /**
   * Repository metadata for rewriting links that escape the docs root.
   */
  readonly repo?: RepoLinkConfig
  /**
   * Optional predicate returning true when a resolved internal slug exists
   * in the site.
   */
  readonly hasSlug?: (slug: string) => boolean
  /**
   * Heading depth range included in `toc` (1..5; default 3 covers h2..h4).
   */
  readonly tocDepth?: number
  /**
   * Strip a leading top-level `h1` node to avoid duplicating the page
   * header.
   */
  readonly stripLeadingH1?: boolean
  /**
   * Enable build-time syntax highlighting (default true).
   */
  readonly highlight?: boolean
}

export interface ParsedDoc {
  readonly document: MarkdownDocument
  readonly toc: readonly TocItem[]
  readonly title?: string
  readonly description?: string
}

type _Node = MarkdownDocument['nodes'][number]
type _Element = [string, Record<string, unknown>, ..._Node[]]

const SCHEME_PREFIX = /^[a-zA-Z][a-zA-Z0-9+.-]*:/
const PLAIN_LANGS = new Set(['', 'text', 'txt', 'plain', 'plaintext'])
const LINE_NUMBERS_META = /\b(?:lines|showLineNumbers)\b/
const HEADING_TAGS = new Set(['h1', 'h2', 'h3', 'h4', 'h5', 'h6'])
const BREADCRUMB_TAGS = new Set(['a', 'strong', 'em', 'code', 'span'])
const BREADCRUMB_SEPARATOR = /[›»]|(?:^|\s)\/(?:\s|$)/
const SENTENCE_PUNCTUATION = /[.!?](?:\s|$)/

function is_element(node: _Node | undefined): node is _Element {
  return (
    Array.isArray(node) &&
    typeof node[0] === 'string' &&
    typeof node[1] === 'object' &&
    node[1] !== null &&
    !Array.isArray(node[1])
  )
}

function flatten_text(node: _Node): string {
  if (typeof node === 'string') return node
  if (!Array.isArray(node)) return ''
  return node
    .slice(2)
    .map((child) => flatten_text(child as _Node))
    .join('')
}

function walk_elements(
  nodes: readonly _Node[],
  visit: (el: _Element) => void,
): void {
  for (const node of nodes) {
    if (!is_element(node)) continue
    visit(node)
    walk_elements(node.slice(2) as _Node[], visit)
  }
}

function children_of(
  element: _Element | undefined,
  tag: string,
): _Element[] {
  if (!element) return []
  return (element.slice(2) as _Node[]).filter(
    (child): child is _Element => is_element(child) && child[0] === tag,
  )
}

function label_table(table: _Element): void {
  const [head] = children_of(table, 'thead')
  const [body] = children_of(table, 'tbody')
  const [header] = children_of(head, 'tr')
  const labels = children_of(header, 'th').map(node_text)
  if (labels.length < 3 || labels.includes(undefined)) return

  for (const row of children_of(body, 'tr')) {
    children_of(row, 'td').forEach((cell, index) => {
      cell[1]['data-column'] = labels[index]
    })
  }
}

function is_relative_href(href: string): boolean {
  if (!href || href.startsWith('#') || href.startsWith('/')) return false
  return !SCHEME_PREFIX.test(href)
}

function split_href(href: string): {
  readonly path: string
  readonly suffix: string
} {
  const hash = href.indexOf('#')
  const query = href.indexOf('?')
  const cut =
    hash !== -1 && query !== -1
      ? Math.min(hash, query)
      : Math.max(hash, query)

  return cut === -1
    ? { path: href, suffix: '' }
    : { path: href.slice(0, cut), suffix: href.slice(cut) }
}

function relative_to_scope(
  key: string,
  collection: string | undefined,
  raw_path: string,
): string {
  const prefix = collection ? `${collection}/` : ''
  const scoped =
    prefix && key.startsWith(prefix) ? key.slice(prefix.length) : key
  const dir = posix.dirname(scoped)

  return posix.normalize(dir === '.' ? raw_path : `${dir}/${raw_path}`)
}

function escapes_scope(normalized: string): boolean {
  return normalized === '..' || normalized.startsWith('../')
}

function file_dirname(file: string | undefined): string {
  if (!file) return ''
  const dir = posix.dirname(file.replace(/\\/g, '/'))

  return dir === '.' ? '' : dir
}

function repo_anchor_dir(options: ParseDocOptions): string {
  const base_dir = options.repo
    ? options.repo.dir.replace(/^\/+|\/+$/g, '')
    : ''
  const file_dir = file_dirname(options.file)

  if (!file_dir) return base_dir
  return base_dir ? posix.join(base_dir, file_dir) : file_dir
}

function resolve_repo_url(
  raw_path: string,
  suffix: string,
  options: ParseDocOptions,
): string | undefined {
  const { repo } = options

  if (!repo) return undefined
  const anchor = repo_anchor_dir(options)
  const target = posix.normalize(
    anchor ? `${anchor}/${raw_path}` : raw_path,
  )

  if (escapes_scope(target)) return undefined
  const origin = repo.url.replace(/\/+$/, '')
  const clean = target.replace(/^\/+/, '')

  return `${origin}/blob/${repo.branch}/${clean}${suffix}`
}

function resolve_internal_md(
  raw_path: string,
  suffix: string,
  options: ParseDocOptions,
): { readonly slug: string; readonly href: string } | undefined {
  if (!raw_path.toLowerCase().endsWith('.md')) return undefined
  const dir = posix.dirname(options.key)
  const without_ext = raw_path.slice(0, -'.md'.length)
  const joined = dir === '.' ? without_ext : `${dir}/${without_ext}`
  const normalized = posix.normalize(joined)

  if (escapes_scope(normalized)) return undefined
  const slug = slug_of(normalized)

  return {
    slug,
    href: `${path_of(options.i18n, options.locale, slug)}${suffix}`,
  }
}

function apply_repo_link(
  attrs: Record<string, unknown>,
  path: string,
  suffix: string,
  options: ParseDocOptions,
): void {
  const repo_url = resolve_repo_url(path, suffix, options)

  if (!repo_url) return
  attrs.href = repo_url
  attrs.target ??= '_blank'
  attrs.rel ??= 'noopener noreferrer'
}

function scope_collection(options: ParseDocOptions): string | undefined {
  return options.mounted === false ? undefined : options.collection
}

function resolve_escaped_internal(
  path: string,
  suffix: string,
  options: ParseDocOptions,
): string | undefined {
  if (options.mounted === true || !options.hasSlug) return undefined
  const internal = resolve_internal_md(path, suffix, options)

  return internal && options.hasSlug(internal.slug)
    ? internal.href
    : undefined
}

function apply_escaped_link(
  attrs: Record<string, unknown>,
  path: string,
  suffix: string,
  options: ParseDocOptions,
): void {
  const internal = resolve_escaped_internal(path, suffix, options)

  if (internal) {
    attrs.href = internal
    return
  }
  apply_repo_link(attrs, path, suffix, options)
}

function rewrite_link_element(
  el: _Element,
  options: ParseDocOptions,
): void {
  const [, attrs] = el
  const href = typeof attrs.href === 'string' ? attrs.href : ''

  if (!is_relative_href(href)) return
  const { path, suffix } = split_href(href)
  const scoped = relative_to_scope(
    options.key,
    scope_collection(options),
    path,
  )

  if (escapes_scope(scoped)) {
    apply_escaped_link(attrs, path, suffix, options)
    return
  }

  const rewritten = resolve_internal_md(path, suffix, options)

  if (rewritten) attrs.href = rewritten.href
}

/**
 * Converts heading text to a GitHub-compatible anchor ID (matching
 * `github-slugger`: preserves leading digits and consecutive hyphens
 * created by removed punctuation such as ` & ` or ` / `).
 */
export function github_slugify(text: string): string {
  return text
    .normalize('NFC')
    .trim()
    .toLowerCase()
    .replace(/[^\p{L}\p{M}\p{N}\s_-]/gu, '')
    .replace(/\s/g, '-')
}

function explicit_id([, attrs]: _Element): string | undefined {
  const { id } = attrs

  return typeof id === 'string' && id.length > 0 ? id : undefined
}

function next_unique_id(
  base: string,
  counts: Map<string, number>,
  used: Set<string>,
): string {
  let count = counts.get(base) ?? 0
  let id = count === 0 ? base : `${base}-${count}`

  while (used.has(id)) {
    count += 1
    id = `${base}-${count}`
  }
  counts.set(base, count + 1)
  used.add(id)
  return id
}

function assign_github_heading_ids(nodes: readonly _Node[]): void {
  const used = new Set<string>()
  const counts = new Map<string, number>()

  walk_elements(nodes, (el) => {
    if (!HEADING_TAGS.has(el[0])) return
    const existing = explicit_id(el)

    if (existing) used.add(existing)
  })

  walk_elements(nodes, (el) => {
    if (!HEADING_TAGS.has(el[0]) || explicit_id(el)) return
    const base = github_slugify(flatten_text(el))

    if (base) el[1].id = next_unique_id(base, counts, used)
  })
}

/**
 * Comark post-plugin that assigns GitHub-compatible heading IDs so
 * cross-page and same-page `#anchor` links authored for GitHub match
 * rendered heading `id` attributes and ToC entries.
 */
export function github_heading_ids() {
  return defineComarkPlugin(() => ({
    name: 'prophecy-github-heading-ids',
    post(state) {
      assign_github_heading_ids(state.tree.nodes)
    },
  }))()
}

/**
 * Comark post-plugin that rewrites relative `.md` links to Prophecy URLs
 * and escaping repository links to `[repo]` blob URLs.
 */
export function rewrite_md_links(options: ParseDocOptions) {
  return defineComarkPlugin(() => ({
    name: 'prophecy-rewrite-md-links',
    post(state) {
      walk_elements(state.tree.nodes, (el) => {
        if (el[0] === 'a') rewrite_link_element(el, options)
      })
    },
  }))()
}

function merge_class(existing: unknown, extra: string): string {
  if (typeof existing !== 'string' || !existing.trim()) return extra
  const parts = existing.split(/\s+/)

  return parts.includes(extra) ? existing : `${existing} ${extra}`
}

function token_nodes(raw: string, tokens: readonly Token[]): _Node[] {
  return tokens.map(({ start, end, kind }): _Node => {
    const text = raw.slice(start, end)

    if (kind === TokenKind.Plain) return text
    return ['span', { class: `p-syn-${kindName(kind)}` }, text]
  })
}

function line_attrs(
  line_number: number,
  highlights: ReadonlySet<number>,
): Record<string, unknown> {
  return highlights.has(line_number)
    ? { 'class': 'line', 'data-highlighted': '' }
    : { class: 'line' }
}

function highlighted_set(value: unknown): Set<number> {
  if (!Array.isArray(value)) return new Set()
  return new Set(
    value.filter((item): item is number => typeof item === 'number'),
  )
}

function code_lines(
  raw: string,
  lang: string,
  highlights: ReadonlySet<number>,
): _Element[] {
  const lines =
    PLAIN_LANGS.has(lang) || !raw
      ? raw.split('\n')
      : splitLines(raw, all().tokenize(raw, lang))

  return lines.map((line, index): _Element => [
    'span',
    line_attrs(index + 1, highlights),
    ...(typeof line === 'string' ? [line] : token_nodes(raw, line)),
  ])
}

function has_line_numbers(attrs: Record<string, unknown>): boolean {
  if (attrs.lines === true || attrs.showLineNumbers === true) return true
  return (
    typeof attrs.meta === 'string' && LINE_NUMBERS_META.test(attrs.meta)
  )
}

function code_child(
  pre: _Element,
): { readonly code: _Element; readonly raw: string } | undefined {
  const [, , child] = pre

  if (!is_element(child) || child[0] !== 'code') return undefined
  return { code: child, raw: flatten_text(child) }
}

function attach_mermaid_svg(
  attrs: Record<string, unknown>,
  raw: string,
): void {
  const svg = render_mermaid_svg(raw)
  if (svg) attrs.svg = svg
}

function highlight_pre(pre: _Element): void {
  const found = code_child(pre)

  if (!found) return
  const [, attrs] = pre
  const { code, raw } = found
  const lang =
    typeof attrs.language === 'string'
      ? attrs.language.trim().toLowerCase()
      : ''

  attrs.raw = raw
  if (has_line_numbers(attrs)) attrs.lines = true
  if (lang === 'mermaid') {
    attach_mermaid_svg(attrs, raw)
    return
  }

  const highlights = highlighted_set(attrs.highlights)
  const nodes = code_lines(raw, lang, highlights)

  attrs.class = merge_class(attrs.class, 'p-highlight')
  pre[2] = ['code', { ...code[1] }, ...nodes]
}

const TYPE_CLASS_RE = /^([a-z0-9_+-]+)-type$/i

function field_type_lang(attrs: Record<string, unknown>): string {
  return typeof attrs.lang === 'string' && attrs.lang.trim()
    ? attrs.lang.trim().toLowerCase()
    : 'ts'
}

function inline_type_lang(
  attrs: Record<string, unknown>,
): string | undefined {
  if (typeof attrs.class !== 'string') return undefined
  return TYPE_CLASS_RE.exec(attrs.class.trim())?.[1]?.toLowerCase()
}

function type_expression_lang([tag, attrs]: _Element): string | undefined {
  if (tag === 'param-field' || tag === 'field') {
    return field_type_lang(attrs)
  }
  if (tag === 'code') return inline_type_lang(attrs)
  return undefined
}

function highlight_type(element: _Element, lang: string): void {
  const [tag, attrs] = element
  const raw = tag === 'code' ? flatten_text(element) : attrs.type
  if (typeof raw !== 'string' || !raw.trim()) return

  const nodes = token_nodes(raw, all().tokenize(raw, lang))

  if (tag === 'code') {
    element.splice(2, element.length - 2, ...nodes)
  } else {
    element.push(['template', { name: 'typeCode' }, ...nodes])
  }
}

export function syntax_highlight() {
  return defineComarkPlugin(() => ({
    name: 'prophecy-syntax-highlight',
    post(state) {
      walk_elements(state.tree.nodes, (el) => {
        if (el[0] === 'pre') {
          highlight_pre(el)
        } else {
          const lang = type_expression_lang(el)
          if (lang) highlight_type(el, lang)
        }
      })
    },
  }))()
}

function to_toc_items(links: readonly TocLink[] | undefined): TocItem[] {
  if (!links) return []
  return links.map((link) => {
    const children = link.children?.length
      ? to_toc_items(link.children)
      : undefined

    return children
      ? { id: link.id, text: link.text, depth: link.depth, children }
      : { id: link.id, text: link.text, depth: link.depth }
  })
}

function is_content_element(node: _Node | undefined): node is _Element {
  return is_element(node) && node[0] !== 'hr'
}

function find_leading_h1(nodes: readonly _Node[]): number {
  const indices = nodes
    .map((node, index) => (is_content_element(node) ? index : -1))
    .filter((index) => index !== -1)
    .slice(0, 2)

  return (
    indices.find((index) => {
      const node = nodes[index]

      return is_element(node) && node[0] === 'h1'
    }) ?? -1
  )
}

function description_after(
  nodes: readonly _Node[],
  h1_index: number,
): string | undefined {
  const next = nodes.slice(h1_index + 1).find(is_content_element)

  if (!next || next[0] !== 'p') return undefined
  return flatten_text(next).trim() || undefined
}

function string_field(value: unknown): string | undefined {
  return typeof value === 'string' ? value : undefined
}

function node_text(node: _Node | undefined): string | undefined {
  return node ? flatten_text(node).trim() || undefined : undefined
}

function resolve_doc_description(
  nodes: readonly _Node[],
  h1_index: number,
  meta_desc: string | undefined,
): string | undefined {
  if (h1_index <= 0) return meta_desc
  return description_after(nodes, h1_index) ?? meta_desc
}

function is_breadcrumb_child(child: _Node): boolean {
  if (typeof child === 'string') return !SENTENCE_PUNCTUATION.test(child)
  return is_element(child) && BREADCRUMB_TAGS.has(child[0])
}

function is_link_element(node: _Node | undefined): boolean {
  return is_element(node) && node[0] === 'a'
}

function has_breadcrumb_separator(children: readonly _Node[]): boolean {
  return children.some(
    (child) =>
      typeof child === 'string' && BREADCRUMB_SEPARATOR.test(child),
  )
}

function is_breadcrumb_children(children: readonly _Node[]): boolean {
  return (
    children.length >= 2 &&
    is_link_element(children[0]) &&
    children.every(is_breadcrumb_child) &&
    has_breadcrumb_separator(children)
  )
}

/**
 * Detects a GitHub-style manual breadcrumb paragraph immediately above an
 * H1 (e.g. `[Docs](../README.md) › [Section](./README.md)`).
 */
export function is_breadcrumb_paragraph(node: _Node | undefined): boolean {
  return (
    is_element(node) &&
    node[0] === 'p' &&
    is_breadcrumb_children(node.slice(2) as _Node[])
  )
}

function strip_leading_header(nodes: _Node[], h1_index: number): void {
  const has_breadcrumb =
    h1_index > 0 && is_breadcrumb_paragraph(nodes[h1_index - 1])

  nodes.splice(h1_index, 1)
  if (has_breadcrumb) nodes.splice(h1_index - 1, 1)
}

function sync_doc_meta(
  meta: Record<string, unknown>,
  title: string | undefined,
  description: string | undefined,
): void {
  if (title !== undefined) meta.title = title
  if (description !== undefined) meta.description = description
  else delete meta.description
}

function extract_doc_meta(
  doc: MarkdownDocument,
  strip_leading_h1: boolean,
): { readonly title?: string; readonly description?: string } {
  const h1_index = find_leading_h1(doc.nodes)
  const title =
    string_field(doc.meta.title) ??
    node_text(h1_index === -1 ? undefined : doc.nodes[h1_index])
  const description = resolve_doc_description(
    doc.nodes,
    h1_index,
    string_field(doc.meta.description),
  )

  if (strip_leading_h1 && h1_index !== -1) {
    strip_leading_header(doc.nodes, h1_index)
  }
  sync_doc_meta(doc.meta, title, description)

  return { title, description }
}

function clamp_toc_depth(depth: number | undefined): number {
  if (depth === undefined) return 3
  return Math.min(5, Math.max(1, Math.trunc(depth)))
}

/**
 * Parses a documentation Markdown file with TOML frontmatter/block props,
 * ToC extraction, external link attributes, relative `.md`/repo link
 * rewriting, and build-time dual-theme syntax highlighting.
 */
export async function parse_doc_markdown(
  source: string,
  options: ParseDocOptions,
): Promise<ParsedDoc> {
  const depth = clamp_toc_depth(options.tocDepth)
  const plugins = [
    toml(),
    titleDescription({
      titleTag: 'h1',
      descriptionTag: 'p',
      remove: false,
    }),
    github_heading_ids(),
    tocPlugin({ depth, searchDepth: 4 }),
    externalLinks({ target: '_blank', rel: 'noopener noreferrer' }),
    rewrite_md_links(options),
    ...(options.highlight === false ? [] : [syntax_highlight()]),
  ]
  const document = await parseMarkdown(source, {
    autoClose: false,
    headingIds: false,
    plugins,
  })
  walk_elements(document.nodes, (element) => {
    if (element[0] === 'table') label_table(element)
  })
  const toc_meta = document.meta.toc as
    | { readonly links?: TocLink[] }
    | undefined
  const toc = to_toc_items(toc_meta?.links)
  const { title, description } = extract_doc_meta(
    document,
    options.stripLeadingH1 === true,
  )

  return { document, toc, title, description }
}

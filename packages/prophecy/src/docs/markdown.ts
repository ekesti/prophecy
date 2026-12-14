import { posix } from 'node:path'

import { defineComarkPlugin, parseMarkdown } from 'comark'
import type { MarkdownDocument } from 'comark'
import toml from 'comark-toml'
import externalLinks from 'comark/plugins/external-links'
import titleDescription from 'comark/plugins/title-description'
import tocPlugin from 'comark/plugins/toc'
import type { TocLink } from 'comark/plugins/toc'
import { bundledLanguages, createHighlighter } from 'shiki'
import type { BundledLanguage, Highlighter, ThemedToken } from 'shiki'

import { slug_of } from '#src/content/entry.ts'
import { path_of } from '#src/i18n.ts'
import type { I18nSpec } from '#src/i18n.ts'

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
   * Collection id containing this entry, used to detect links escaping the
   * collection root into the surrounding repository.
   */
  readonly collection?: string
  /**
   * Entry file path relative to the collection source or site root.
   */
  readonly file?: string
  /**
   * Repository metadata for rewriting links that escape the docs root.
   */
  readonly repo?: RepoLinkConfig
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
   * Enable build-time Shiki syntax highlighting (default true).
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

const LIGHT_THEME = 'vitesse-light'
const DARK_THEME = 'vitesse-dark'
const SCHEME_PREFIX = /^[a-zA-Z][a-zA-Z0-9+.-]*:/
const PLAIN_LANGS = new Set(['', 'text', 'txt', 'plain', 'plaintext'])
const LINE_NUMBERS_META = /\b(?:lines|showLineNumbers)\b/

let highlighter_promise: Promise<Highlighter> | undefined
const loaded_langs = new Map<string, Promise<void>>()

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

function resolve_md_href(
  raw_path: string,
  suffix: string,
  options: ParseDocOptions,
): string | undefined {
  if (!raw_path.toLowerCase().endsWith('.md')) return undefined
  const dir = posix.dirname(options.key)
  const without_ext = raw_path.slice(0, -'.md'.length)
  const joined = dir === '.' ? without_ext : `${dir}/${without_ext}`
  const normalized = posix.normalize(joined)

  if (escapes_scope(normalized)) return undefined
  const slug = slug_of(normalized)

  return `${path_of(options.i18n, options.locale, slug)}${suffix}`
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

function rewrite_link_element(
  el: _Element,
  options: ParseDocOptions,
): void {
  const [, attrs] = el
  const href = typeof attrs.href === 'string' ? attrs.href : ''

  if (!is_relative_href(href)) return
  const { path, suffix } = split_href(href)
  const scoped = relative_to_scope(options.key, options.collection, path)

  if (escapes_scope(scoped)) {
    apply_repo_link(attrs, path, suffix, options)
    return
  }

  const rewritten = resolve_md_href(path, suffix, options)

  if (rewritten) attrs.href = rewritten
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

function get_highlighter(): Promise<Highlighter> {
  highlighter_promise ??= createHighlighter({
    themes: [LIGHT_THEME, DARK_THEME],
    langs: [],
  })
  return highlighter_promise
}

function is_bundled_lang(lang: string): lang is BundledLanguage {
  return Object.hasOwn(bundledLanguages, lang)
}

async function ensure_language(
  highlighter: Highlighter,
  lang: string,
): Promise<BundledLanguage | undefined> {
  if (!is_bundled_lang(lang)) return undefined

  let pending = loaded_langs.get(lang)

  if (!pending) {
    pending = highlighter.loadLanguage(lang).then(() => undefined)
    loaded_langs.set(lang, pending)
  }
  await pending
  return lang
}

function merge_class(existing: unknown, extra: string): string {
  if (typeof existing !== 'string' || !existing.trim()) return extra
  const parts = existing.split(/\s+/)

  return parts.includes(extra) ? existing : `${existing} ${extra}`
}

function format_token_style(token: ThemedToken): string {
  const style = token.htmlStyle

  if (!style) return ''
  return Object.entries(style)
    .map(([key, value]) => `${key}:${value}`)
    .join(';')
}

function token_to_node(token: ThemedToken): _Node {
  const style = format_token_style(token)

  return style ? ['span', { style }, token.content] : token.content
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

function plain_lines(
  raw: string,
  highlights: ReadonlySet<number>,
): _Element[] {
  return raw
    .split('\n')
    .map((line, index): _Element => [
      'span',
      line_attrs(index + 1, highlights),
      line,
    ])
}

function token_lines(
  lines: readonly (readonly ThemedToken[])[],
  highlights: ReadonlySet<number>,
): _Element[] {
  return lines.map((line, index): _Element => [
    'span',
    line_attrs(index + 1, highlights),
    ...line.map(token_to_node),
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

async function highlight_pre(pre: _Element): Promise<void> {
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
  if (lang === 'mermaid') return

  const highlights = highlighted_set(attrs.highlights)
  const nodes = await build_code_lines(raw, lang, highlights)

  attrs.class = merge_class(attrs.class, 'shiki')
  pre[2] = ['code', { ...code[1] }, ...nodes]
}

async function build_code_lines(
  raw: string,
  lang: string,
  highlights: ReadonlySet<number>,
): Promise<_Element[]> {
  if (PLAIN_LANGS.has(lang)) return plain_lines(raw, highlights)

  const highlighter = await get_highlighter()
  const loaded = await ensure_language(highlighter, lang)

  if (!loaded) return plain_lines(raw, highlights)
  const { tokens } = highlighter.codeToTokens(raw, {
    lang: loaded,
    themes: { light: LIGHT_THEME, dark: DARK_THEME },
    defaultColor: false,
  })

  return token_lines(tokens, highlights)
}

/**
 * Server/build-only Comark post-plugin that highlights fenced code blocks
 * with Shiki using dual CSS variables (`--shiki-light` / `--shiki-dark`).
 */
export function shiki_highlight() {
  return defineComarkPlugin(() => ({
    name: 'prophecy-shiki-highlight',
    async post(state) {
      const pres: _Element[] = []

      walk_elements(state.tree.nodes, (el) => {
        if (el[0] === 'pre') pres.push(el)
      })
      await Promise.all(pres.map(highlight_pre))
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

  if (strip_leading_h1 && h1_index !== -1) doc.nodes.splice(h1_index, 1)

  return { title, description }
}

function clamp_toc_depth(depth: number | undefined): number {
  if (depth === undefined) return 3
  return Math.min(5, Math.max(1, Math.trunc(depth)))
}

/**
 * Parses a documentation Markdown file with TOML frontmatter/block props,
 * ToC extraction, external link attributes, relative `.md`/repo link
 * rewriting, and build-time dual-theme Shiki highlighting.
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
    tocPlugin({ depth, searchDepth: 4 }),
    externalLinks({ target: '_blank', rel: 'noopener noreferrer' }),
    rewrite_md_links(options),
    ...(options.highlight === false ? [] : [shiki_highlight()]),
  ]
  const document = await parseMarkdown(source, {
    autoClose: false,
    plugins,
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

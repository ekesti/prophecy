import { readFile } from 'node:fs/promises'
import {
  isAbsolute,
  posix,
  relative,
  resolve as resolve_path,
} from 'node:path'

import { renderMermaidSVG } from 'beautiful-mermaid'
import { defineComarkPlugin, parseMarkdown } from 'comark'
import type { ComarkPlugin, MarkdownDocument } from 'comark'
import toml from 'comark-toml'
import emoji from 'comark/plugins/emoji'
import externalLinks from 'comark/plugins/external-links'
import footnotes from 'comark/plugins/footnotes'
import titleDescription from 'comark/plugins/title-description'
import tocPlugin from 'comark/plugins/toc'
import type { TocLink } from 'comark/plugins/toc'
import { kindName, splitLines, TokenKind } from 'limn-hl'
import type { Token } from 'limn-hl'
import { all } from 'limn-hl/lang'

import { slug_of } from '../content/entry'
import { path_of } from '../i18n'
import type { I18nSpec } from '../i18n'
import { forgeBlobUrl } from './forge'
import { render_mermaid_svg } from './mermaid'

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

export interface SyntaxHighlightOptions {
  /**
   * Optional callback invoked when a `mermaid` fenced code block fails
   * build-time SVG rendering.
   */
  readonly onMermaidError?: (source: string, message: string) => void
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
  /**
   * Template variables for `{{key}}` placeholder substitution. Escaped
   * `\{{key}}` renders literally as `{{key}}`; undefined keys stay
   * untouched. Fenced code blocks stay skipped unless tagged with `vars`.
   */
  readonly vars?: Readonly<Record<string, string | number | boolean>>
  /**
   * Site root directory used to resolve filesystem `::include` partials and
   * `<<<` code snippets with strict path-traversal guarding.
   */
  readonly root?: string
  /**
   * Custom async reader for `::include` partials and `<<<` code snippets.
   * Receives a normalized root-relative path and returns file text or
   * `undefined`.
   */
  readonly readInclude?: (src: string) => Promise<string | undefined>
  /**
   * Optional resolver rewriting relative co-located image `src` attributes
   * (e.g. `./diagram.png` → `/_assets/docs/diagram.png`).
   */
  readonly resolveAsset?: (rel: string) => string | undefined
  /**
   * Optional callback invoked when a `mermaid` code block fails build-time
   * validation/rendering.
   */
  readonly onMermaidError?: (source: string, message: string) => void
  /**
   * Extra Comark plugins appended after Prophecy's built-in documentation
   * plugins.
   */
  readonly comarkPlugins?: readonly ComarkPlugin[]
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
const WINDOWS_DRIVE_RE = /^[a-zA-Z]:[\\/]/
const PLAIN_LANGS = new Set(['', 'text', 'txt', 'plain', 'plaintext'])
const LINE_NUMBERS_META = /\b(?:lines|showLineNumbers)\b/
const HEADING_TAGS = new Set(['h1', 'h2', 'h3', 'h4', 'h5', 'h6'])
const BREADCRUMB_TAGS = new Set(['a', 'strong', 'em', 'code', 'span'])
const BREADCRUMB_SEPARATOR = /[›»]|(?:^|\s)\/(?:\s|$)/
const SENTENCE_PUNCTUATION = /[.!?](?:\s|$)/
const VAR_TOKEN_RE = /(\\?)\{\{\s*([a-zA-Z0-9_.-]+)\s*\}\}/g
const FENCE_OPEN_RE = /^[ \t]{0,3}(`{3,}|~{3,})/
const FENCE_CLOSE_RE = /^[ \t]{0,3}(`{3,}|~{3,})[ \t]*$/
const FENCE_VARS_RE =
  /(\[[^\]]*\]|\{[^}]*\})|(?:^|[ \t]+)vars(?=[ \t\r]|$)/g
const INCLUDE_LINE_RE =
  /^[ \t]*::include\{[ \t]*src=(?:"([^"]+)"|'([^']+)')[^}]*\}[ \t]*$/
const CLOSE_MDC_LINE_RE = /^[ \t]*::[ \t]*$/
const SNIPPET_LINE_RE =
  /^[ \t]*<<<[ \t]+([^\s#{[]+)(?:#([a-zA-Z0-9_.-]+))?(?:\{([^}]+)\})?(?:[ \t]+\[([^\]]+)\])?(?:[ \t]+([a-zA-Z0-9_+-]+))?[ \t]*$/
const REGION_START_RE =
  /^[ \t]*(?:\/\/|#|--|\/\*|<!--)[ \t]*#region[ \t]+([a-zA-Z0-9_.-]+)[ \t]*(?:\*\/|-->)?[ \t]*$/
const REGION_END_RE =
  /^[ \t]*(?:\/\/|#|--|\/\*|<!--)[ \t]*#endregion(?:[ \t]+[a-zA-Z0-9_.-]+)?[ \t]*(?:\*\/|-->)?[ \t]*$/
const LINE_DIRECTIVE_RE =
  /[ \t]*(?:(?:\/\/|#|--)[ \t]*\[!code\s+(\+\+|--|focus|error|warning)\][ \t]*|\/\*[ \t]*\[!code\s+(\+\+|--|focus|error|warning)\][ \t]*\*\/[ \t]*|<!--[ \t]*\[!code\s+(\+\+|--|focus|error|warning)\][ \t]*-->[ \t]*)$/

const EXT_TO_LANG: Readonly<Record<string, string>> = {
  ts: 'ts',
  mts: 'ts',
  cts: 'ts',
  tsx: 'tsx',
  js: 'js',
  mjs: 'js',
  cjs: 'js',
  jsx: 'jsx',
  svelte: 'svelte',
  html: 'html',
  css: 'css',
  scss: 'scss',
  json: 'json',
  toml: 'toml',
  yaml: 'yaml',
  yml: 'yaml',
  md: 'md',
  sh: 'bash',
  bash: 'bash',
  zsh: 'bash',
  go: 'go',
  rs: 'rust',
  py: 'py',
  rb: 'rb',
  sql: 'sql',
  wgsl: 'wgsl',
  nix: 'nix',
  c: 'c',
  h: 'c',
  cpp: 'cpp',
  cc: 'cpp',
  hpp: 'cpp',
  java: 'java',
  zig: 'zig',
  lf: 'lineform',
  lineform: 'lineform',
}

interface _FenceState {
  readonly char: string
  readonly length: number
  readonly vars?: boolean
}

function open_fence(line: string): _FenceState | undefined {
  const open = FENCE_OPEN_RE.exec(line)?.[1]

  return open ? { char: open[0] as string, length: open.length } : undefined
}

function closes_fence(line: string, current: _FenceState): boolean {
  const close = FENCE_CLOSE_RE.exec(line)?.[1]

  return (
    close !== undefined &&
    close[0] === current.char &&
    close.length >= current.length
  )
}

function next_fence_state(
  line: string,
  current: _FenceState | undefined,
): _FenceState | undefined {
  if (!current) return open_fence(line)
  return closes_fence(line, current) ? undefined : current
}

function is_absolute_include(raw: string): boolean {
  return (
    raw.startsWith('/') ||
    raw.startsWith('\\') ||
    WINDOWS_DRIVE_RE.test(raw)
  )
}

function strip_at_prefix(raw: string): {
  readonly path: string
  readonly from_root: boolean
} {
  if (raw.startsWith('@/')) {
    return { path: raw.slice(2), from_root: true }
  }
  return { path: raw, from_root: false }
}

function is_relative_include(path: string, from_root: boolean): boolean {
  return !from_root && (path.startsWith('./') || path.startsWith('../'))
}

function join_include_path(
  path: string,
  is_relative: boolean,
  current_dir: string,
): string {
  return is_relative && current_dir ? `${current_dir}/${path}` : path
}

function assert_safe_include_path(
  normalized: string,
  raw_src: string,
): void {
  if (escapes_scope(normalized) || normalized === '.') {
    throw new Error(`Include path escapes root: ${raw_src}`)
  }
}

function normalize_include_path(
  raw_src: string,
  current_dir: string,
): { readonly normalized: string; readonly bare: boolean } {
  const trimmed = raw_src.trim().replace(/\\/g, '/')

  if (!trimmed || is_absolute_include(trimmed)) {
    throw new Error(`Include path escapes root: ${raw_src}`)
  }
  const { path, from_root } = strip_at_prefix(trimmed)
  const is_relative = is_relative_include(path, from_root)
  const normalized = posix.normalize(
    join_include_path(path, is_relative, current_dir),
  )

  assert_safe_include_path(normalized, raw_src)
  return { normalized, bare: !from_root && !is_relative }
}

function is_within_root(root_abs: string, target_abs: string): boolean {
  const rel = relative(root_abs, target_abs)

  return (
    rel.length > 0 &&
    rel !== '..' &&
    !rel.startsWith('../') &&
    !rel.startsWith('..\\') &&
    !isAbsolute(rel)
  )
}

async function read_fs_candidate(
  root_abs: string,
  rel_path: string,
): Promise<string | undefined> {
  const target = resolve_path(root_abs, rel_path)

  if (!is_within_root(root_abs, target)) {
    throw new Error(`Include path escapes root: ${rel_path}`)
  }
  try {
    return await readFile(target, 'utf8')
  } catch {
    return undefined
  }
}

function content_fallback_path(
  normalized: string,
  bare: boolean,
  prefer_content: boolean,
): string | undefined {
  if (!bare || !prefer_content || normalized.startsWith('content/')) {
    return undefined
  }
  return `content/${normalized}`
}

function include_candidates(
  normalized: string,
  bare: boolean,
  current_dir: string,
  prefer_content: boolean,
): string[] {
  if (!bare) return [normalized]
  const out: string[] = []
  const content_path = content_fallback_path(
    normalized,
    bare,
    prefer_content,
  )

  if (current_dir) out.push(posix.normalize(`${current_dir}/${normalized}`))
  if (content_path) out.push(content_path)
  if (!out.includes(normalized)) out.push(normalized)
  return out
}

interface _ReadIncludeResult {
  readonly content: string
  readonly resolved: string
}

async function read_first_candidate(
  candidates: readonly string[],
  reader: (candidate: string) => Promise<string | undefined>,
): Promise<_ReadIncludeResult | undefined> {
  const results = await Promise.all(
    candidates.map(async (candidate) => ({
      candidate,
      content: await reader(candidate),
    })),
  )
  const found = results.find(
    (item): item is { candidate: string; content: string } =>
      item.content !== undefined,
  )

  return found
    ? { content: found.content, resolved: found.candidate }
    : undefined
}

async function read_include_file(
  normalized: string,
  bare: boolean,
  current_dir: string,
  options: ParseDocOptions,
  prefer_content: boolean,
): Promise<_ReadIncludeResult | undefined> {
  const { readInclude, root } = options

  if (readInclude) {
    const content_path = content_fallback_path(
      normalized,
      bare,
      prefer_content,
    )
    const candidates = content_path
      ? [normalized, content_path]
      : [normalized]

    return read_first_candidate(candidates, readInclude)
  }
  if (!root) return undefined
  const root_abs = resolve_path(root)
  const candidates = include_candidates(
    normalized,
    bare,
    current_dir,
    prefer_content,
  )

  return read_first_candidate(candidates, (candidate) =>
    read_fs_candidate(root_abs, candidate),
  )
}

type _IncludeToken =
  | { readonly kind: 'line'; readonly text: string }
  | {
      readonly kind: 'include'
      readonly src: string
      readonly original: string
    }

function match_include_src(line: string): string | undefined {
  const match = INCLUDE_LINE_RE.exec(line)

  return match?.[1] ?? match?.[2]
}

function to_include_token(line: string, in_fence: boolean): _IncludeToken {
  const src = in_fence ? undefined : match_include_src(line)

  return src !== undefined
    ? { kind: 'include', src, original: line }
    : { kind: 'line', text: line }
}

function scan_include_tokens(source: string): _IncludeToken[] {
  const tokens: _IncludeToken[] = []
  let fence: _FenceState | undefined
  let skip_close = false

  for (const line of source.split('\n')) {
    const consumed_close = skip_close && CLOSE_MDC_LINE_RE.test(line)
    skip_close = false
    if (consumed_close) continue
    const prev_fence = fence
    fence = next_fence_state(line, fence)
    const token = to_include_token(line, Boolean(prev_fence ?? fence))

    tokens.push(token)
    skip_close = token.kind === 'include'
  }
  return tokens
}

async function resolve_include_token(
  token: _IncludeToken,
  current_dir: string,
  options: ParseDocOptions,
  stack: ReadonlySet<string>,
): Promise<string> {
  if (token.kind === 'line') return token.text
  const { normalized, bare } = normalize_include_path(
    token.src,
    current_dir,
  )

  if (stack.has(normalized)) {
    throw new Error(`Cyclic Markdown include detected: ${normalized}`)
  }
  const loaded = await read_include_file(
    normalized,
    bare,
    current_dir,
    options,
    true,
  )

  if (!loaded) return token.original
  if (stack.has(loaded.resolved)) {
    throw new Error(`Cyclic Markdown include detected: ${loaded.resolved}`)
  }
  const next_stack = new Set(stack)

  next_stack.add(normalized)
  next_stack.add(loaded.resolved)
  return expand_markdown_includes(
    loaded.content,
    options,
    loaded.resolved,
    next_stack,
  )
}

async function expand_markdown_includes(
  source: string,
  options: ParseDocOptions,
  current_file: string | undefined,
  stack: ReadonlySet<string>,
): Promise<string> {
  if (!options.root && !options.readInclude) return source
  const current_dir = file_dirname(current_file)
  const tokens = scan_include_tokens(source)
  const parts = await Promise.all(
    tokens.map((token) =>
      resolve_include_token(token, current_dir, options, stack),
    ),
  )

  return parts.join('\n')
}

function replace_var_tokens(
  segment: string,
  vars: Readonly<Record<string, string | number | boolean>>,
): string {
  return segment.replace(
    VAR_TOKEN_RE,
    (match, slash: string, key: string) => {
      if (slash === '\\') return match.slice(1)
      return Object.hasOwn(vars, key) ? String(vars[key]) : match
    },
  )
}

function count_backticks(text: string, start: number): number {
  let end = start

  while (end < text.length && text[end] === '`') end += 1
  return end - start
}

function is_paragraph_break(text: string, cursor: number): boolean {
  return text[cursor] === '\n' && text[cursor + 1] === '\n'
}

function find_closing_ticks(
  text: string,
  from: number,
  ticks: number,
): number {
  let cursor = from

  while (cursor < text.length && !is_paragraph_break(text, cursor)) {
    const run = count_backticks(text, cursor)

    if (run === ticks) return cursor + run
    cursor += Math.max(1, run)
  }
  return -1
}

function interpolate_outside_inline_code(
  text: string,
  vars: Readonly<Record<string, string | number | boolean>>,
): string {
  if (!text.includes('`')) return replace_var_tokens(text, vars)
  const parts: string[] = []
  let plain_start = 0
  let cursor = 0

  while (cursor < text.length) {
    if (text[cursor] !== '`') {
      cursor += 1
      continue
    }
    const ticks = count_backticks(text, cursor)
    const close_end = find_closing_ticks(text, cursor + ticks, ticks)

    if (close_end === -1) {
      cursor += ticks
      continue
    }
    parts.push(replace_var_tokens(text.slice(plain_start, cursor), vars))
    parts.push(text.slice(cursor, close_end))
    cursor = close_end
    plain_start = close_end
  }
  parts.push(replace_var_tokens(text.slice(plain_start), vars))
  return parts.join('')
}

function parse_vars_fence(line: string): {
  readonly line: string
  readonly enabled: boolean
} {
  const match = FENCE_OPEN_RE.exec(line)

  if (!match) return { line, enabled: false }
  const [prefix] = match
  const info = line.slice(prefix.length)
  let enabled = false
  const cleaned = info.replace(
    FENCE_VARS_RE,
    (_token, preserved?: string) => {
      if (preserved) return preserved
      enabled = true
      return ''
    },
  )

  if (!enabled) return { line, enabled: false }
  return {
    line: `${prefix}${cleaned.replace(/[ \t]+$/, '')}`,
    enabled: true,
  }
}

function flush_prose(
  prose: string[],
  out: string[],
  vars: Readonly<Record<string, string | number | boolean>>,
): void {
  if (prose.length === 0) return
  out.push(interpolate_outside_inline_code(prose.join('\n'), vars))
  prose.length = 0
}

function step_inside_fence(
  line: string,
  fence: _FenceState,
  vars: Readonly<Record<string, string | number | boolean>>,
): { readonly fence: _FenceState | undefined; readonly text: string } {
  if (closes_fence(line, fence)) return { fence: undefined, text: line }
  const text = fence.vars ? replace_var_tokens(line, vars) : line

  return { fence, text }
}

function step_outside_fence(
  line: string,
): { readonly fence: _FenceState; readonly text: string } | undefined {
  const opened = open_fence(line)

  if (!opened) return undefined
  const parsed = parse_vars_fence(line)

  return {
    fence: { ...opened, vars: parsed.enabled },
    text: parsed.line,
  }
}

function step_vars_line(
  line: string,
  fence: _FenceState | undefined,
  vars: Readonly<Record<string, string | number | boolean>>,
):
  | { readonly fence: _FenceState | undefined; readonly text: string }
  | undefined {
  return fence
    ? step_inside_fence(line, fence, vars)
    : step_outside_fence(line)
}

function interpolate_vars(
  source: string,
  vars: Readonly<Record<string, string | number | boolean>> | undefined,
): string {
  if (!vars) return source
  const out: string[] = []
  const prose: string[] = []
  let fence: _FenceState | undefined

  for (const line of source.split('\n')) {
    const fenced = step_vars_line(line, fence, vars)

    if (fenced) {
      flush_prose(prose, out, vars)
      const { fence: next_fence, text } = fenced

      fence = next_fence
      out.push(text)
    } else {
      prose.push(line)
    }
  }
  flush_prose(prose, out, vars)
  return out.join('\n')
}

interface _SnippetDirective {
  readonly path: string
  readonly region?: string
  readonly highlights?: string
  readonly title?: string
  readonly lang?: string
}

type _SnippetToken =
  | { readonly kind: 'line'; readonly text: string }
  | {
      readonly kind: 'snippet'
      readonly directive: _SnippetDirective
      readonly original: string
    }

function parse_snippet_line(line: string): _SnippetDirective | undefined {
  const match = SNIPPET_LINE_RE.exec(line)

  if (!match?.[1]) return undefined
  return {
    path: match[1],
    region: match[2],
    highlights: match[3],
    title: match[4],
    lang: match[5],
  }
}

function scan_snippet_tokens(source: string): _SnippetToken[] {
  const lines = source.split('\n')
  const tokens: _SnippetToken[] = []
  let fence: _FenceState | undefined

  for (const line of lines) {
    const prev_fence = fence
    fence = next_fence_state(line, fence)
    const directive =
      !prev_fence && !fence ? parse_snippet_line(line) : undefined

    if (directive) {
      tokens.push({ kind: 'snippet', directive, original: line })
    } else {
      tokens.push({ kind: 'line', text: line })
    }
  }
  return tokens
}

function line_indent(line: string): number {
  return line.length - line.trimStart().length
}

function min_indent(lines: readonly string[]): number {
  const non_empty = lines.filter((line) => line.trim().length > 0)

  if (non_empty.length === 0) return 0
  return Math.min(...non_empty.map(line_indent))
}

function dedent_lines(lines: readonly string[]): string {
  const pad = min_indent(lines)
  const stripped =
    pad > 0 ? lines.map((line) => line.slice(pad)) : [...lines]

  return stripped.join('\n').replace(/\n+$/, '')
}

function region_bounds(
  lines: readonly string[],
  region: string,
): { readonly start: number; readonly end: number } | undefined {
  const start = lines.findIndex(
    (line) => REGION_START_RE.exec(line)?.[1] === region,
  )

  if (start === -1) return undefined
  const rel_end = lines
    .slice(start + 1)
    .findIndex((line) => REGION_END_RE.test(line))
  const end = rel_end === -1 ? lines.length : start + 1 + rel_end

  return { start: start + 1, end }
}

function extract_region(content: string, region: string): string {
  const lines = content.split(/\r?\n/)
  const bounds = region_bounds(lines, region)

  if (!bounds) return content.replace(/\r?\n$/, '')
  return dedent_lines(lines.slice(bounds.start, bounds.end))
}

function infer_lang_from_path(file_path: string): string {
  const base = posix.basename(file_path)
  const dot = base.lastIndexOf('.')

  if (dot <= 0) return 'text'
  const ext = base.slice(dot + 1).toLowerCase()

  return EXT_TO_LANG[ext] ?? ext
}

function safe_fence_ticks(content: string): string {
  let max_run = 2

  for (const [ticks] of content.matchAll(/`+/g)) {
    if (ticks.length > max_run) max_run = ticks.length
  }
  return '`'.repeat(max_run + 1)
}

function format_snippet_fence(
  content: string,
  directive: _SnippetDirective,
  display_path: string,
): string {
  const lang = directive.lang ?? infer_lang_from_path(display_path)
  const label = directive.title ?? display_path
  const hl = directive.highlights ? ` {${directive.highlights}}` : ''
  const fence = safe_fence_ticks(content)

  return `${fence}${lang} [${label}]${hl}\n${content}\n${fence}`
}

async function resolve_snippet_token(
  token: _SnippetToken,
  current_dir: string,
  options: ParseDocOptions,
): Promise<string> {
  if (token.kind === 'line') return token.text
  const { directive } = token
  const { normalized, bare } = normalize_include_path(
    directive.path,
    current_dir,
  )
  const loaded = await read_include_file(
    normalized,
    bare,
    current_dir,
    options,
    false,
  )

  if (!loaded) return token.original
  const body = directive.region
    ? extract_region(loaded.content, directive.region)
    : loaded.content.replace(/\r?\n$/, '')

  return format_snippet_fence(body, directive, normalized)
}

async function expand_code_snippets(
  source: string,
  options: ParseDocOptions,
): Promise<string> {
  if (!options.root && !options.readInclude) return source
  const current_dir = file_dirname(options.file)
  const tokens = scan_snippet_tokens(source)
  const parts = await Promise.all(
    tokens.map((token) =>
      resolve_snippet_token(token, current_dir, options),
    ),
  )

  return parts.join('\n')
}

/**
 * Expands `::include`, `{{vars}}` (outside code, or inside fenced blocks
 * tagged `vars`), and `<<<` code snippets on raw Markdown before parsing or
 * serving `text/markdown`.
 */
export async function preprocess_markdown(
  source: string,
  options: Pick<ParseDocOptions, 'file' | 'root' | 'readInclude' | 'vars'>,
): Promise<string> {
  const initial_stack = new Set<string>()
  const doc_options = options as ParseDocOptions

  if (options.file) {
    initial_stack.add(posix.normalize(options.file.replace(/\\/g, '/')))
  }
  const with_includes = await expand_markdown_includes(
    source,
    doc_options,
    options.file,
    initial_stack,
  )
  const with_vars = interpolate_vars(with_includes, options.vars)

  return expand_code_snippets(with_vars, doc_options)
}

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

const RAW_FENCE_META_RE = /(?:^|\s)raw(?=\s|$)/i

function is_code_group_tag(tag: string): boolean {
  return (
    tag.replace(/([a-z0-9])([A-Z])/g, '$1-$2').toLowerCase() ===
    'code-group'
  )
}

function has_fence_filename(
  attrs: Readonly<Record<string, unknown>>,
): boolean {
  return (
    typeof attrs.filename === 'string' && attrs.filename.trim().length > 0
  )
}

function has_raw_fence_meta(
  attrs: Readonly<Record<string, unknown>>,
): boolean {
  if (attrs.raw === true) return true
  return (
    typeof attrs.meta === 'string' && RAW_FENCE_META_RE.test(attrs.meta)
  )
}

/**
 * Returns true when a fenced `lineform` or `lf` block should remain a plain
 * source code block instead of compiling into an interactive diagram:
 * inside `:::code-group`, when given a `[filename]` label, or with explicit
 * `raw` fence metadata.
 */
export function is_raw_lineform_fence(
  attrs: Readonly<Record<string, unknown>>,
  in_code_group: boolean,
): boolean {
  return (
    in_code_group || has_raw_fence_meta(attrs) || has_fence_filename(attrs)
  )
}

/**
 * Returns true when a fenced `mermaid` block should remain a plain source
 * code block instead of rendering a diagram: inside `:::code-group` or with
 * explicit `raw` fence metadata.
 */
export function is_raw_mermaid_fence(
  attrs: Readonly<Record<string, unknown>>,
  in_code_group: boolean,
): boolean {
  return in_code_group || has_raw_fence_meta(attrs)
}

function walk_elements_in_code_group(
  nodes: readonly _Node[],
  visit: (el: _Element, in_code_group: boolean) => void,
  in_code_group = false,
): void {
  for (const node of nodes) {
    if (!is_element(node)) continue
    visit(node, in_code_group)
    const next_in_group = in_code_group || is_code_group_tag(node[0])

    walk_elements_in_code_group(
      node.slice(2) as _Node[],
      visit,
      next_in_group,
    )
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
  return `${forgeBlobUrl(repo, target)}${suffix}`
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

function rewrite_img_asset(
  attrs: Record<string, unknown>,
  resolve_asset: ((rel: string) => string | undefined) | undefined,
): void {
  if (!resolve_asset || typeof attrs.src !== 'string') return
  if (!is_relative_href(attrs.src)) return
  const resolved = resolve_asset(attrs.src)

  if (resolved) attrs.src = resolved
}

function optimize_img_element(
  el: _Element,
  options: ParseDocOptions,
): void {
  const [, attrs] = el

  attrs.loading ??= 'lazy'
  attrs.decoding ??= 'async'
  rewrite_img_asset(attrs, options.resolveAsset)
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
        else if (el[0] === 'img') optimize_img_element(el, options)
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

interface _LineDirective {
  readonly diff?: 'add' | 'remove'
  readonly focus?: true
  readonly severity?: 'error' | 'warning'
}

function directive_for_tag(tag: string): _LineDirective {
  if (tag === '++') return { diff: 'add' }
  if (tag === '--') return { diff: 'remove' }
  if (tag === 'focus') return { focus: true }
  if (tag === 'error') return { severity: 'error' }
  return { severity: 'warning' }
}

function matched_directive_tag(match: RegExpExecArray): string | undefined {
  return match[1] ?? match[2] ?? match[3]
}

function strip_line_directive(line: string): {
  readonly text: string
  readonly directive?: _LineDirective
} {
  const match = LINE_DIRECTIVE_RE.exec(line)
  const tag = match ? matched_directive_tag(match) : undefined

  if (!match || !tag) return { text: line }
  return {
    text: line.slice(0, match.index),
    directive: directive_for_tag(tag),
  }
}

function extract_code_directives(raw: string): {
  readonly clean: string
  readonly directives: readonly (_LineDirective | undefined)[]
  readonly hasFocus: boolean
} {
  const lines = raw.split('\n')
  const cleaned: string[] = []
  const directives: (_LineDirective | undefined)[] = []
  let hasFocus = false

  for (const line of lines) {
    const parsed = strip_line_directive(line)

    cleaned.push(parsed.text)
    directives.push(parsed.directive)
    if (parsed.directive?.focus) hasFocus = true
  }
  return { clean: cleaned.join('\n'), directives, hasFocus }
}

function apply_line_directive_attrs(
  attrs: Record<string, unknown>,
  directive: _LineDirective | undefined,
): void {
  if (!directive) return
  if (directive.diff) attrs['data-diff'] = directive.diff
  if (directive.focus) attrs['data-focus'] = ''
  if (directive.severity) attrs['data-severity'] = directive.severity
}

function line_attrs(
  line_number: number,
  highlights: ReadonlySet<number>,
  directive: _LineDirective | undefined,
): Record<string, unknown> {
  const attrs: Record<string, unknown> = { class: 'line' }

  if (highlights.has(line_number)) attrs['data-highlighted'] = ''
  apply_line_directive_attrs(attrs, directive)
  return attrs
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
  directives: readonly (_LineDirective | undefined)[],
): _Element[] {
  const lines =
    PLAIN_LANGS.has(lang) || !raw
      ? raw.split('\n')
      : splitLines(raw, all().tokenize(raw, lang))

  return lines.map((line, index): _Element => [
    'span',
    line_attrs(index + 1, highlights, directives[index]),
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

/**
 * Validates a Mermaid diagram source string using `beautiful-mermaid`.
 * Returns an error message when invalid, or `undefined` when valid.
 */
export function validate_mermaid(source: string): string | undefined {
  const trimmed = source.trim()

  if (!trimmed) return 'Empty Mermaid diagram'
  try {
    renderMermaidSVG(trimmed)
    return undefined
  } catch (error) {
    return error instanceof Error ? error.message : String(error)
  }
}

function attach_mermaid_svg(
  attrs: Record<string, unknown>,
  raw: string,
  on_error?: (source: string, message: string) => void,
): void {
  const svg = render_mermaid_svg(raw)

  if (svg) {
    attrs.svg = svg
    return
  }
  if (on_error) {
    on_error(raw, validate_mermaid(raw) ?? 'Invalid Mermaid diagram')
  }
}

function pre_language(attrs: Record<string, unknown>): string {
  return typeof attrs.language === 'string'
    ? attrs.language.trim().toLowerCase()
    : ''
}

function highlight_code_pre(
  pre: _Element,
  code: _Element,
  raw: string,
  lang: string,
): void {
  const [, attrs] = pre
  const { clean, directives, hasFocus } = extract_code_directives(raw)
  const highlights = highlighted_set(attrs.highlights)
  const nodes = code_lines(clean, lang, highlights, directives)

  attrs.raw = clean
  if (hasFocus) attrs['data-has-focus'] = ''
  attrs.class = merge_class(attrs.class, 'p-highlight')
  pre[2] = ['code', { ...code[1] }, ...nodes]
}

function highlight_pre(
  pre: _Element,
  in_code_group: boolean,
  on_mermaid_error?: (source: string, message: string) => void,
): void {
  const found = code_child(pre)

  if (!found) return
  const [, attrs] = pre
  const { code, raw } = found
  const lang = pre_language(attrs)

  if (has_line_numbers(attrs)) attrs.lines = true
  if (lang === 'mermaid') {
    if (is_raw_mermaid_fence(attrs, in_code_group)) {
      attrs['data-raw'] = ''
    } else {
      attrs.raw = raw
      attach_mermaid_svg(attrs, raw, on_mermaid_error)
      return
    }
  }
  highlight_code_pre(pre, code, raw, lang)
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

const LINEFORM_LANGS = new Set(['lineform', 'lf'])
const LINEFORM_VARIANT_KV_RE =
  /(?:^|\s)variant=(?:"([^"]+)"|'([^']+)'|([a-zA-Z0-9_-]+))(?=\s|$)/i
const LINEFORM_VARIANT_BARE_RE =
  /(?:^|\s)(draft|sketch|technical|minimal)(?=\s|$)/i
const LINEFORM_THEME_KV_RE =
  /(?:^|\s)theme=(?:"([^"]+)"|'([^']+)'|([a-zA-Z0-9_-]+))(?=\s|$)/i
const LINEFORM_ACCENT_KV_RE =
  /(?:^|\s)accent=(?:"([^"]+)"|'([^']+)'|([^\s"']+))(?=\s|$)/i
const LINEFORM_INSPECTOR_KV_RE =
  /(?:^|\s)(?:showInspector|inspector)=(?:"(true|false)"|'(true|false)'|(true|false))(?=\s|$)/i
const LINEFORM_INSPECTOR_BARE_RE =
  /(?:^|\s)(?:showInspector|inspector)(?=\s|$)/i

function normalize_meta_value(value: string, lowercase: boolean): string {
  const trimmed = value.trim()

  return lowercase ? trimmed.toLowerCase() : trimmed
}

function lineform_kv_from_meta(
  meta: string,
  pattern: RegExp,
  lowercase: boolean,
): string | undefined {
  const value = pattern.exec(meta)?.slice(1, 4).find(Boolean)

  return value ? normalize_meta_value(value, lowercase) : undefined
}

function lineform_fence_option(
  attrs: Record<string, unknown>,
  key: string,
  pattern: RegExp,
  lowercase: boolean,
): string | undefined {
  const direct = attrs[key]

  if (typeof direct === 'string' && direct.trim()) {
    return normalize_meta_value(direct, lowercase)
  }
  return typeof attrs.meta === 'string'
    ? lineform_kv_from_meta(attrs.meta, pattern, lowercase)
    : undefined
}

function lineform_fence_variant(
  attrs: Record<string, unknown>,
): string | undefined {
  const explicit = lineform_fence_option(
    attrs,
    'variant',
    LINEFORM_VARIANT_KV_RE,
    true,
  )

  if (explicit) return explicit
  if (typeof attrs.meta !== 'string') return undefined
  return LINEFORM_VARIANT_BARE_RE.exec(attrs.meta)?.[1]?.toLowerCase()
}

function parse_inspector_meta(meta: string): boolean | undefined {
  const kv = lineform_kv_from_meta(meta, LINEFORM_INSPECTOR_KV_RE, true)
  if (kv !== undefined) return kv === 'true'
  return LINEFORM_INSPECTOR_BARE_RE.test(meta) ? true : undefined
}

function lineform_fence_inspector(
  attrs: Record<string, unknown>,
): boolean | undefined {
  const direct = attrs.showInspector ?? attrs.inspector
  if (typeof direct === 'boolean') return direct
  return typeof attrs.meta === 'string'
    ? parse_inspector_meta(attrs.meta)
    : undefined
}

function lineform_fence_attrs(
  source: string,
  attrs: Record<string, unknown>,
): Record<string, unknown> {
  const variant = lineform_fence_variant(attrs)
  const theme = lineform_fence_option(
    attrs,
    'theme',
    LINEFORM_THEME_KV_RE,
    true,
  )
  const accent = lineform_fence_option(
    attrs,
    'accent',
    LINEFORM_ACCENT_KV_RE,
    false,
  )
  const inspector = lineform_fence_inspector(attrs)
  const next: Record<string, unknown> = { source }

  if (variant) next.variant = variant
  if (theme) next.theme = theme
  if (accent) next.accent = accent
  if (inspector !== undefined) next.inspector = inspector
  return next
}

function transform_lineform_pre(
  el: _Element,
  in_code_group: boolean,
): void {
  const found = code_child(el)

  if (!found) return
  const [, attrs] = el
  const lang = pre_language(attrs)

  if (!LINEFORM_LANGS.has(lang)) return
  if (is_raw_lineform_fence(attrs, in_code_group)) return
  const source_pre: _Element = [
    'pre',
    { language: lang, raw: true },
    ['code', { class: `language-${lang}` }, found.raw],
  ]

  el.splice(
    0,
    el.length,
    'lineform',
    lineform_fence_attrs(found.raw, attrs),
    source_pre,
  )
}

/**
 * Comark post-plugin that transforms fenced `lineform` and `lf` code blocks
 * into `lineform` component nodes with `{ source, variant?, theme?, accent?
 * }`. Blocks inside `:::code-group`, with a `[filename]` label, or with
 * explicit `raw` metadata stay as source code blocks.
 */
export function lineform_blocks() {
  return defineComarkPlugin(() => ({
    name: 'prophecy-lineform-blocks',
    post(state) {
      walk_elements_in_code_group(state.tree.nodes, (el, in_code_group) => {
        if (el[0] === 'pre') transform_lineform_pre(el, in_code_group)
      })
    },
  }))()
}

interface _TabSeed {
  readonly label: string
  readonly value?: string
  readonly badge?: string
}

function trimmed_attr(
  attrs: Readonly<Record<string, unknown>>,
  key: string,
): string {
  const value = attrs[key]

  return typeof value === 'string' ? value.trim() : ''
}

function seed_from_tab(el: _Element): _TabSeed | undefined {
  const [, attrs] = el
  const label = trimmed_attr(attrs, 'label')

  if (!label) return undefined
  const value = trimmed_attr(attrs, 'value')
  const badge = trimmed_attr(attrs, 'badge')

  return {
    label,
    ...(value ? { value } : {}),
    ...(badge ? { badge } : {}),
  }
}

function first_attr(
  attrs: Readonly<Record<string, unknown>>,
  keys: readonly string[],
): string {
  for (const key of keys) {
    const found = trimmed_attr(attrs, key)

    if (found) return found
  }
  return ''
}

function seed_from_pre(el: _Element): _TabSeed {
  const [, attrs] = el
  const lang = first_attr(attrs, ['language', 'lang'])
  const name = first_attr(attrs, ['filename', 'title'])

  if (name && lang) return { label: name, badge: lang }
  return { label: name || lang || 'Code' }
}

function collect_tab_seeds(
  el: _Element,
  kind: 'tabs' | 'code-group',
): _TabSeed[] {
  const children = (el.slice(2) as _Node[]).filter(is_element)

  if (kind === 'tabs') {
    return children
      .filter((child) => child[0].toLowerCase() === 'tab')
      .map(seed_from_tab)
      .filter((seed): seed is _TabSeed => seed !== undefined)
  }
  return children.filter((child) => child[0] === 'pre').map(seed_from_pre)
}

function normalize_tab_container(
  tag: string,
): 'tabs' | 'code-group' | undefined {
  const kebab = tag.replace(/([a-z0-9])([A-Z])/g, '$1-$2').toLowerCase()

  if (kebab === 'tabs') return 'tabs'
  return kebab === 'code-group' ? 'code-group' : undefined
}

function seed_tab_container(el: _Element): void {
  const kind = normalize_tab_container(el[0])

  if (!kind || Array.isArray(el[1].tabs)) return
  const seeds = collect_tab_seeds(el, kind)

  if (seeds.length > 0) el[1].tabs = seeds
}

/**
 * Comark post-plugin that attaches pre-computed `tabs` metadata to `tabs`
 * and `code-group` elements so their tab buttons render during SSR with
 * zero layout shift and accessible DOM order.
 */
export function tab_headers() {
  return defineComarkPlugin(() => ({
    name: 'prophecy-tab-headers',
    post(state) {
      walk_elements(state.tree.nodes, seed_tab_container)
    },
  }))()
}

export function syntax_highlight(options: SyntaxHighlightOptions = {}) {
  return defineComarkPlugin(() => ({
    name: 'prophecy-syntax-highlight',
    post(state) {
      walk_elements_in_code_group(state.tree.nodes, (el, in_code_group) => {
        if (el[0] === 'pre') {
          highlight_pre(el, in_code_group, options.onMermaidError)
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
 * partial & snippet inclusion, `{{vars}}` interpolation, footnotes, emoji,
 * ToC extraction, external link attributes, relative `.md`/repo link
 * rewriting, image optimization, and build-time dual-theme syntax
 * highlighting with line directives.
 */
export async function parse_doc_markdown(
  source: string,
  options: ParseDocOptions,
): Promise<ParsedDoc> {
  const preprocessed = await preprocess_markdown(source, options)
  const depth = clamp_toc_depth(options.tocDepth)
  const plugins = [
    toml(),
    emoji(),
    titleDescription({
      titleTag: 'h1',
      descriptionTag: 'p',
      remove: false,
    }),
    github_heading_ids(),
    tocPlugin({ depth, searchDepth: 4 }),
    footnotes(),
    externalLinks({ target: '_blank', rel: 'noopener noreferrer' }),
    rewrite_md_links(options),
    lineform_blocks(),
    ...(options.comarkPlugins ?? []),
    ...(options.highlight === false
      ? []
      : [syntax_highlight({ onMermaidError: options.onMermaidError })]),
    tab_headers(),
  ]
  const document = await parseMarkdown(preprocessed, {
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

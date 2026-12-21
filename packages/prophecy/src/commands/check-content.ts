import { existsSync } from 'node:fs'
import { readdir, readFile } from 'node:fs/promises'
import { dirname, join, posix, resolve as resolve_path } from 'node:path'
import { pathToFileURL } from 'node:url'

import { parseMarkdown } from 'comark'
import type { ComarkPlugin, MarkdownDocument } from 'comark'
import toml from 'comark-toml'
import {
  compileLineform,
  formatDiagnostic as format_lineform_diagnostic,
} from 'lineform'
import type { Diagnostic as LineformDiagnostic } from 'lineform'

import type { ProphecyConfig } from '#src/config'
import { resolve_relative_asset_url } from '#src/content/assets'
import { slug_of } from '#src/content/entry'
import { error, warn } from '#src/diagnostics'
import type { Diagnostic } from '#src/diagnostics'
import {
  github_heading_ids,
  is_raw_lineform_fence,
  is_raw_mermaid_fence,
  validate_mermaid,
} from '#src/docs/markdown'
import { find_folder_redirect } from '#src/docs/nav'
import { delocalize_path, locale_of } from '#src/i18n'
import { discovery_paths } from '#src/paths'
import { resolve_plugin_meta } from '#src/plugin'
import type { ProphecyPlugin } from '#src/plugin'
import { find_entry } from '#src/resolve'
import type { Entry, Site } from '#src/resolve'
import type { Icon } from '#src/spec/schema'

type _Node = MarkdownDocument['nodes'][number]
type _Element = [string, Record<string, unknown>, ..._Node[]]

const SCHEME_RE = /^[a-z][a-z0-9+.-]*:/i

const COMPONENT_CANDIDATES = [
  'components.ts',
  'components.mts',
  'components.js',
  'components.mjs',
]

const CONFIG_CANDIDATES = [
  'prophecy.config.ts',
  'prophecy.config.mts',
  'prophecy.config.mjs',
  'prophecy.config.js',
]

const HTML_TAGS: ReadonlySet<string> = new Set([
  'a',
  'abbr',
  'address',
  'article',
  'aside',
  'audio',
  'b',
  'bdi',
  'bdo',
  'blockquote',
  'br',
  'button',
  'canvas',
  'caption',
  'cite',
  'code',
  'col',
  'colgroup',
  'data',
  'datalist',
  'dd',
  'del',
  'details',
  'dfn',
  'dialog',
  'div',
  'dl',
  'dt',
  'em',
  'embed',
  'fieldset',
  'figcaption',
  'figure',
  'footer',
  'form',
  'h1',
  'h2',
  'h3',
  'h4',
  'h5',
  'h6',
  'header',
  'hgroup',
  'hr',
  'i',
  'iframe',
  'img',
  'input',
  'ins',
  'kbd',
  'label',
  'legend',
  'li',
  'main',
  'map',
  'mark',
  'math',
  'menu',
  'meter',
  'nav',
  'noscript',
  'object',
  'ol',
  'optgroup',
  'option',
  'output',
  'p',
  'picture',
  'pre',
  'progress',
  'q',
  'rp',
  'rt',
  'ruby',
  's',
  'samp',
  'script',
  'search',
  'section',
  'select',
  'slot',
  'small',
  'source',
  'span',
  'strong',
  'style',
  'sub',
  'summary',
  'sup',
  'svg',
  'table',
  'tbody',
  'td',
  'template',
  'textarea',
  'tfoot',
  'th',
  'thead',
  'time',
  'tr',
  'track',
  'u',
  'ul',
  'var',
  'video',
  'wbr',
  'path',
  'circle',
  'rect',
  'line',
  'polygon',
  'polyline',
  'g',
  'defs',
  'use',
  'text',
  'tspan',
  'clippath',
  'mask',
  'lineargradient',
  'radialgradient',
  'stop',
])

const BUILTIN_MDC_TAGS: ReadonlySet<string> = new Set([
  'callout',
  'alert',
  'tabs',
  'tab',
  'code-group',
  'steps',
  'step',
  'cards',
  'card',
  'accordion',
  'accordion-item',
  'file-tree',
  'hero',
  'highlight',
  'hl',
  'inline-toc',
  'badge',
  'kbd',
  'param-field',
  'field',
  'chapter',
  'directory',
  'feature',
  'lineform',
  'shot',
])

const CALLOUT_TYPES: ReadonlySet<string> = new Set([
  'note',
  'info',
  'tip',
  'important',
  'warning',
  'caution',
  'danger',
])

interface _MdcNode {
  readonly tag: string
  readonly attrs: Readonly<Record<string, unknown>>
  readonly childTags: readonly string[]
}

interface _ParsedEntry {
  readonly entry: Entry
  readonly headings: ReadonlySet<string>
  readonly links: readonly string[]
  readonly images: readonly string[]
  readonly mdc: readonly _MdcNode[]
  readonly mermaid: readonly string[]
  readonly lineform: readonly string[]
}

function is_element(node: _Node): node is _Element {
  return Array.isArray(node) && typeof node[0] === 'string'
}

function normalize_tag(tag: string): string {
  return tag
    .replace(/([a-z0-9])([A-Z])/g, '$1-$2')
    .replaceAll('_', '-')
    .toLowerCase()
}

function flatten_text(nodes: readonly _Node[]): string {
  return nodes
    .map((node) => {
      if (typeof node === 'string') return node
      return is_element(node) ? flatten_text(node.slice(2) as _Node[]) : ''
    })
    .join('')
}

function direct_child_tags(el: _Element): string[] {
  return (el.slice(2) as _Node[])
    .filter(is_element)
    .map((child) => normalize_tag(child[0]))
}

function attr_string(value: unknown): string {
  return typeof value === 'string' ? value : ''
}

function child_code_class(el: _Element): string {
  const code_child = (el.slice(2) as _Node[]).find(
    (node): node is _Element => is_element(node) && node[0] === 'code',
  )

  if (!code_child) return ''
  const [, code_attrs] = code_child

  return attr_string(code_attrs.className) || attr_string(code_attrs.class)
}

function mermaid_source(
  el: _Element,
  in_code_group: boolean,
): string | undefined {
  const [tag, attrs] = el

  if (tag !== 'pre' || is_raw_mermaid_fence(attrs, in_code_group)) {
    return undefined
  }
  if (attr_string(attrs.language).toLowerCase() === 'mermaid') {
    return pre_code_text(el, attrs)
  }
  return child_code_class(el).includes('language-mermaid')
    ? flatten_text(el.slice(2) as _Node[])
    : undefined
}

const LINEFORM_LANGS: ReadonlySet<string> = new Set(['lineform', 'lf'])

function pre_code_text(
  el: _Element,
  attrs: Readonly<Record<string, unknown>>,
): string {
  return typeof attrs.code === 'string'
    ? attrs.code
    : flatten_text(el.slice(2) as _Node[])
}

function is_lineform_fence(el: _Element): boolean {
  const [tag, attrs] = el

  if (tag !== 'pre') return false
  if (LINEFORM_LANGS.has(attr_string(attrs.language).toLowerCase())) {
    return true
  }
  const cls = child_code_class(el)

  return cls.includes('language-lineform') || cls.includes('language-lf')
}

function lineform_source(
  el: _Element,
  in_code_group: boolean,
): string | undefined {
  if (is_lineform_fence(el)) {
    return is_raw_lineform_fence(el[1], in_code_group)
      ? undefined
      : pre_code_text(el, el[1])
  }
  const [raw_tag, attrs] = el

  if (
    normalize_tag(raw_tag) === 'lineform' &&
    typeof attrs.source === 'string'
  ) {
    return attrs.source
  }
  return undefined
}

interface _CollectedAst {
  readonly headings: Set<string>
  readonly links: string[]
  readonly images: string[]
  readonly mdc: _MdcNode[]
  readonly mermaid: string[]
  readonly lineform: string[]
}

function record_image_ref(
  tag: string,
  attrs: Readonly<Record<string, unknown>>,
  out: _CollectedAst,
): void {
  if ((tag === 'img' || tag === 'shot') && typeof attrs.src === 'string') {
    out.images.push(attrs.src)
  }
}

function record_refs(
  tag: string,
  attrs: Readonly<Record<string, unknown>>,
  out: _CollectedAst,
): void {
  const id = attr_string(attrs.id)

  if (id) out.headings.add(id)
  if (tag === 'a' && typeof attrs.href === 'string') {
    out.links.push(attrs.href)
  }
  record_image_ref(tag, attrs, out)
}

function record_element(
  el: _Element,
  out: _CollectedAst,
  in_code_group: boolean,
): void {
  const [raw_tag, attrs] = el
  const tag = normalize_tag(raw_tag)

  record_refs(tag, attrs, out)
  const mmd = mermaid_source(el, in_code_group)

  if (mmd !== undefined) out.mermaid.push(mmd)
  const lf = lineform_source(el, in_code_group)

  if (lf !== undefined) out.lineform.push(lf)
  if (!HTML_TAGS.has(tag)) {
    out.mdc.push({ tag, attrs, childTags: direct_child_tags(el) })
  }
}

function walk_ast(
  nodes: readonly _Node[],
  out: _CollectedAst,
  in_code_group = false,
): void {
  for (const node of nodes) {
    if (!is_element(node)) continue
    const tag = normalize_tag(node[0])

    record_element(node, out, in_code_group)
    walk_ast(
      node.slice(2) as _Node[],
      out,
      in_code_group || tag === 'code-group',
    )
  }
}

function describe_error(reason: unknown): string {
  return reason instanceof Error ? reason.message : String(reason)
}

async function parse_entry_ast(
  entry: Entry,
  comark_plugins: readonly ComarkPlugin[],
): Promise<{ parsed?: _ParsedEntry; diagnostic?: Diagnostic }> {
  try {
    const raw = await readFile(entry.absolute, 'utf8')
    const doc = await parseMarkdown(raw, {
      autoClose: false,
      plugins: [toml(), github_heading_ids(), ...comark_plugins],
    })
    const out: _CollectedAst = {
      headings: new Set(),
      links: [],
      images: [],
      mdc: [],
      mermaid: [],
      lineform: [],
    }

    walk_ast(doc.nodes, out)
    return { parsed: { entry, ...out } }
  } catch (reason) {
    return {
      diagnostic: error(describe_error(reason), { file: entry.file }),
    }
  }
}

function is_external_url(raw: string): boolean {
  return raw.startsWith('//') || SCHEME_RE.test(raw)
}

function strip_query_hash(raw: string): string {
  return raw.split(/[?#]/)[0] ?? ''
}

function safe_decode(value: string): string {
  try {
    return decodeURIComponent(value)
  } catch {
    return value
  }
}

function split_path_hash(raw: string): {
  readonly path: string
  readonly hash?: string
} {
  const hash_idx = raw.indexOf('#')
  const before = hash_idx === -1 ? raw : raw.slice(0, hash_idx)
  const raw_hash = hash_idx === -1 ? '' : raw.slice(hash_idx + 1)
  const path = before.split('?')[0] ?? ''

  return raw_hash ? { path, hash: safe_decode(raw_hash) } : { path }
}

function static_file_exists(root: string, pathname: string): boolean {
  const clean = pathname.replace(/^\/+/, '')

  return clean.length > 0 && existsSync(join(root, 'static', clean))
}

function route_path_for(
  routes_dir: string,
  parent_path: string,
): string | undefined {
  const rel = posix.relative(
    routes_dir.replaceAll('\\', '/'),
    parent_path.replaceAll('\\', '/'),
  )
  const segments = rel
    .split('/')
    .filter((seg) => seg && seg !== '.' && !seg.startsWith('('))

  if (segments.some((seg) => seg.includes('['))) return undefined
  return segments.length === 0 ? '/' : `/${segments.join('/')}`
}

async function collect_custom_routes(
  root: string,
): Promise<ReadonlySet<string>> {
  const routes_dir = join(root, 'src', 'routes')

  if (!existsSync(routes_dir)) return new Set()
  const entries = await readdir(routes_dir, {
    recursive: true,
    withFileTypes: true,
  })
  const routes = entries
    .filter((item) => item.isFile() && item.name.startsWith('+page.'))
    .map((item) => route_path_for(routes_dir, item.parentPath))
    .filter((route): route is string => route !== undefined)

  return new Set(routes)
}

function entry_key_id(locale: string, slug: string): string {
  return `${locale}:${slug}`
}

interface _LinkContext {
  readonly site: Site
  readonly headings: ReadonlyMap<string, ReadonlySet<string>>
  readonly discovery: ReadonlySet<string>
  readonly custom_routes: ReadonlySet<string>
}

function check_anchor(
  ctx: _LinkContext,
  target: Entry,
  hash: string | undefined,
  href: string,
  file: string,
): Diagnostic[] {
  if (!hash) return []
  const ids = ctx.headings.get(entry_key_id(target.locale, target.slug))

  if (!ids || ids.has(hash)) return []
  return [
    error(`Broken anchor "${href}" (heading "#${hash}" not found)`, {
      file,
    }),
  ]
}

function normalize_relative_md(entry: Entry, path: string): string {
  const dir = posix.dirname(entry.key)
  const without_ext = path.slice(0, -'.md'.length)

  return posix.normalize(
    dir === '.' ? without_ext : `${dir}/${without_ext}`,
  )
}

function check_relative_md_link(
  ctx: _LinkContext,
  entry: Entry,
  path: string,
  hash: string | undefined,
  href: string,
): Diagnostic[] {
  const normalized = normalize_relative_md(entry, path)

  if (normalized === '..' || normalized.startsWith('../')) {
    return ctx.site.spec.repo
      ? []
      : [error(`Broken relative link "${href}"`, { file: entry.file })]
  }
  const slug = slug_of(normalized)
  const target = find_entry(ctx.site, entry.locale, slug)

  return target
    ? check_anchor(ctx, target.entry, hash, href, entry.file)
    : [
        error(`Broken link "${href}" (target "${slug}" not found)`, {
          file: entry.file,
        }),
      ]
}

function is_known_non_entry_path(ctx: _LinkContext, path: string): boolean {
  const normalized = path.length > 1 ? path.replace(/\/+$/, '') : path

  return (
    ctx.discovery.has(normalized) ||
    ctx.custom_routes.has(normalized) ||
    ctx.site.assets.has(normalized) ||
    static_file_exists(ctx.site.root, normalized)
  )
}

function check_root_link(
  ctx: _LinkContext,
  path: string,
  hash: string | undefined,
  href: string,
  where: Pick<Diagnostic, 'file' | 'path'>,
): Diagnostic[] {
  if (is_known_non_entry_path(ctx, path)) return []

  const locale = locale_of(ctx.site.spec, path)
  const slug = delocalize_path(ctx.site.spec, path).replace(
    /^\/+|\/+$/g,
    '',
  )
  const target = find_entry(ctx.site, locale, slug)

  if (target) {
    return check_anchor(ctx, target.entry, hash, href, where.file ?? '')
  }
  if (find_folder_redirect(ctx.site, locale, slug)) return []
  return [error(`Broken internal link "${href}"`, where)]
}

function check_local_href(
  ctx: _LinkContext,
  entry: Entry,
  trimmed: string,
): Diagnostic[] {
  const { path, hash } = split_path_hash(trimmed)

  if (!path) return check_anchor(ctx, entry, hash, trimmed, entry.file)
  if (path.startsWith('/')) {
    return check_root_link(ctx, path, hash, trimmed, { file: entry.file })
  }
  return path.toLowerCase().endsWith('.md')
    ? check_relative_md_link(ctx, entry, path, hash, trimmed)
    : []
}

function check_markdown_link(
  ctx: _LinkContext,
  entry: Entry,
  href: string,
): Diagnostic[] {
  const trimmed = href.trim()

  return !trimmed || is_external_url(trimmed)
    ? []
    : check_local_href(ctx, entry, trimmed)
}

function check_spec_link(
  ctx: _LinkContext,
  to: string,
  where: Pick<Diagnostic, 'file' | 'path'>,
): Diagnostic[] {
  const trimmed = to.trim()

  if (!trimmed || is_external_url(trimmed)) return []
  const normalized = trimmed.startsWith('/') ? trimmed : `/${trimmed}`
  const { path, hash } = split_path_hash(normalized)
  const slug = path.replace(/^\/+|\/+$/g, '')

  if (slug in ctx.site.spec.collections) return []
  return check_root_link(ctx, path, hash, trimmed, where)
}

function check_spec_links(ctx: _LinkContext, config: string): Diagnostic[] {
  const nav_issues = ctx.site.spec.nav.flatMap((item, i) =>
    check_spec_link(ctx, item.to, { file: config, path: `nav[${i}].to` }),
  )
  const footer_issues = (ctx.site.spec.footer?.groups ?? []).flatMap(
    (group, gi) =>
      group.links.flatMap((link, li) =>
        check_spec_link(ctx, link.to, {
          file: config,
          path: `footer.groups[${gi}].links[${li}].to`,
        }),
      ),
  )

  return [...nav_issues, ...footer_issues]
}

function check_frontmatter_slug_target(
  ctx: _LinkContext,
  entry: Entry,
  field: 'prev' | 'next',
  trimmed: string,
): Diagnostic[] {
  if (trimmed.toLowerCase().endsWith('.md')) {
    return check_relative_md_link(ctx, entry, trimmed, undefined, trimmed)
  }
  const slug = trimmed.replace(/^\/+|\/+$/g, '')

  return find_entry(ctx.site, entry.locale, slug)
    ? []
    : [
        error(`Broken ${field} target "${trimmed}"`, {
          file: entry.file,
          path: field,
        }),
      ]
}

function check_frontmatter_nav_link(
  ctx: _LinkContext,
  entry: Entry,
  field: 'prev' | 'next',
  value: string | false | undefined,
): Diagnostic[] {
  if (typeof value !== 'string') return []
  const trimmed = value.trim()

  return !trimmed || is_external_url(trimmed)
    ? []
    : check_frontmatter_slug_target(ctx, entry, field, trimmed)
}

function relative_asset_exists(
  site: Site,
  clean: string,
  entry: Entry | undefined,
): boolean {
  if (!entry) return existsSync(resolve_path(site.root, clean))
  if (existsSync(resolve_path(dirname(entry.absolute), clean))) return true
  return (
    resolve_relative_asset_url(
      site.assets,
      entry.key,
      entry.locale,
      site.spec.i18n.default,
      clean,
    ) !== undefined
  )
}

function root_asset_exists(site: Site, clean: string): boolean {
  return site.assets.has(clean) || static_file_exists(site.root, clean)
}

function asset_exists_for_path(
  site: Site,
  raw: string,
  entry?: Entry,
): boolean {
  const trimmed = raw.trim()

  if (!trimmed || is_external_url(trimmed)) return true
  const clean = strip_query_hash(trimmed)

  if (!clean) return true
  return clean.startsWith('/')
    ? root_asset_exists(site, clean)
    : relative_asset_exists(site, clean, entry)
}

function icon_asset_paths(
  icon: Icon | false | undefined,
  base_path: string,
): { readonly src: string; readonly path: string }[] {
  if (!icon) return []
  if (typeof icon === 'string') return [{ src: icon, path: base_path }]
  if ('svg' in icon) return [{ src: icon.svg, path: `${base_path}.svg` }]
  return [
    { src: icon.light, path: `${base_path}.light` },
    { src: icon.dark, path: `${base_path}.dark` },
  ]
}

function check_spec_assets(site: Site, config: string): Diagnostic[] {
  const { site: info, theme } = site.spec
  const refs = [
    ...icon_asset_paths(info.icon, 'site.icon'),
    ...icon_asset_paths(info.logo, 'site.logo'),
    ...icon_asset_paths(info.secondary_logo, 'site.secondary_logo'),
    ...(info.image ? [{ src: info.image, path: 'site.image' }] : []),
    ...(theme.css ? [{ src: theme.css, path: 'theme.css' }] : []),
  ]

  return refs.flatMap(({ src, path }) =>
    asset_exists_for_path(site, src)
      ? []
      : [error(`Asset not found: "${src}"`, { file: config, path })],
  )
}

function check_entry_assets(
  site: Site,
  parsed: _ParsedEntry,
): Diagnostic[] {
  const { entry, images } = parsed
  const { image, cover } = entry.frontmatter
  const fm_issues = [
    ...(image && !asset_exists_for_path(site, image, entry)
      ? [
          error(`Asset not found: "${image}"`, {
            file: entry.file,
            path: 'image',
          }),
        ]
      : []),
    ...(cover && !asset_exists_for_path(site, cover, entry)
      ? [
          error(`Asset not found: "${cover}"`, {
            file: entry.file,
            path: 'cover',
          }),
        ]
      : []),
  ]
  const body_issues = images.flatMap((src) =>
    asset_exists_for_path(site, src, entry)
      ? []
      : [error(`Asset not found: "${src}"`, { file: entry.file })],
  )

  return [...fm_issues, ...body_issues]
}

interface _ResolvedExtensions {
  readonly extraTags: ReadonlySet<string>
  readonly comarkPlugins: readonly ComarkPlugin[]
  readonly allowUnknown: boolean
}

function has_site_components_file(root: string): boolean {
  const src_dir = join(root, 'src')

  return COMPONENT_CANDIDATES.some((name) =>
    existsSync(join(src_dir, name)),
  )
}

async function load_optional_config(root: string): Promise<ProphecyConfig> {
  const file = CONFIG_CANDIDATES.map((name) => join(root, name)).find((p) =>
    existsSync(p),
  )

  if (!file) return {}
  try {
    const mod = (await import(
      /* @vite-ignore */ pathToFileURL(file).href
    )) as {
      default?: ProphecyConfig
    }

    return mod.default ?? {}
  } catch {
    return {}
  }
}

function split_config_plugins(config: ProphecyConfig): {
  readonly specifiers: readonly string[]
  readonly inline: readonly ProphecyPlugin[]
} {
  const list = config.plugins ?? []

  return {
    specifiers: list.filter(
      (item): item is string => typeof item === 'string',
    ),
    inline: list.filter(
      (item): item is ProphecyPlugin => typeof item !== 'string',
    ),
  }
}

function inline_component_keys(
  inline: readonly ProphecyPlugin[],
  site: Site,
): string[] {
  const from_inline = inline.flatMap((plugin) =>
    plugin.components ? Object.keys(plugin.components) : [],
  )
  const from_brand = site.brand?.components
    ? Object.keys(site.brand.components)
    : []

  return [...from_inline, ...from_brand]
}

async function resolve_site_extensions(
  site: Site,
): Promise<_ResolvedExtensions> {
  const user_config = await load_optional_config(site.root)
  const { specifiers, inline } = split_config_plugins(user_config)
  const inline_clients = inline.flatMap((plugin) =>
    plugin.client ? [plugin.client] : [],
  )
  const all_specifiers = [
    ...new Set([...site.spec.plugins, ...specifiers, ...inline_clients]),
  ]
  const metas = await Promise.all(
    all_specifiers.map((spec) => resolve_plugin_meta(site.root, spec)),
  )
  const keys = [
    ...metas.flatMap((meta) => meta.componentKeys),
    ...inline_component_keys(inline, site),
  ]
  const comarkPlugins: ComarkPlugin[] = [
    ...metas.flatMap((meta) => meta.comarkPlugins),
    ...inline.flatMap((plugin) => plugin.comarkPlugins ?? []),
    ...(user_config.markdown?.comarkPlugins ?? []),
  ]

  return {
    extraTags: new Set(keys.map(normalize_tag)),
    comarkPlugins,
    allowUnknown: has_site_components_file(site.root),
  }
}

function check_callout_props(node: _MdcNode, file: string): Diagnostic[] {
  const { type } = node.attrs

  if (type === undefined) return []
  const text = typeof type === 'string' ? type : JSON.stringify(type)
  const normalized = text.trim().toLowerCase()

  return CALLOUT_TYPES.has(normalized)
    ? []
    : [
        error(
          `Unknown ::${node.tag} type "${text}"; expected one of: ${[...CALLOUT_TYPES].join(', ')}`,
          { file },
        ),
      ]
}

function check_param_field_props(
  node: _MdcNode,
  file: string,
): Diagnostic[] {
  const { name } = node.attrs

  return typeof name === 'string' && name.trim().length > 0
    ? []
    : [error(`::${node.tag} requires a non-empty "name" prop`, { file })]
}

function check_container_children(
  node: _MdcNode,
  expected: string,
  file: string,
): Diagnostic[] {
  return node.childTags.includes(expected)
    ? []
    : [warn(`::${node.tag} has no ::${expected} child blocks`, { file })]
}

function check_tab_props(node: _MdcNode, file: string): Diagnostic[] {
  const has_label =
    (typeof node.attrs.label === 'string' &&
      node.attrs.label.trim() !== '') ||
    (typeof node.attrs.title === 'string' && node.attrs.title.trim() !== '')

  return has_label
    ? []
    : [warn('::tab should declare a "label" prop', { file })]
}

type _MdcChecker = (node: _MdcNode, file: string) => Diagnostic[]

const MDC_CHECKERS: Readonly<Record<string, _MdcChecker>> = {
  'callout': check_callout_props,
  'alert': check_callout_props,
  'param-field': check_param_field_props,
  'field': check_param_field_props,
  'tabs': (node, file) => check_container_children(node, 'tab', file),
  'tab': check_tab_props,
  'steps': (node, file) => check_container_children(node, 'step', file),
  'cards': (node, file) => check_container_children(node, 'card', file),
}

function check_known_mdc(node: _MdcNode, file: string): Diagnostic[] {
  const check_fn = MDC_CHECKERS[node.tag]

  return check_fn ? check_fn(node, file) : []
}

function check_mdc_node(
  node: _MdcNode,
  file: string,
  extra_tags: ReadonlySet<string>,
  allow_unknown: boolean,
): Diagnostic[] {
  if (!BUILTIN_MDC_TAGS.has(node.tag)) {
    if (extra_tags.has(node.tag)) return []
    return allow_unknown
      ? []
      : [error(`Unknown MDC component "::${node.tag}"`, { file })]
  }
  return check_known_mdc(node, file)
}

function check_mermaid_blocks(
  blocks: readonly string[],
  file: string,
): Diagnostic[] {
  return blocks.flatMap((source) => {
    const problem = validate_mermaid(source)

    return problem
      ? [warn(`Invalid Mermaid diagram: ${problem}`, { file })]
      : []
  })
}

function map_lineform_diagnostic(
  diag: LineformDiagnostic,
  source: string,
  file: string,
): Diagnostic | undefined {
  if (diag.severity === 'error') {
    return error(
      `Invalid Lineform diagram:\n${format_lineform_diagnostic(diag, source)}`,
      { file },
    )
  }
  if (diag.severity === 'warning') {
    return warn(
      `Lineform diagram warning:\n${format_lineform_diagnostic(diag, source)}`,
      { file },
    )
  }
  return undefined
}

function check_lineform_blocks(
  blocks: readonly string[],
  file: string,
): Diagnostic[] {
  return blocks.flatMap((source) => {
    const { diagnostics } = compileLineform(source)

    return diagnostics
      .map((diag) => map_lineform_diagnostic(diag, source, file))
      .filter((item): item is Diagnostic => item !== undefined)
  })
}

/**
 * Compiler-grade content validation for `prophecy check`: parses every
 * Markdown body and validates internal links, `#heading` anchors,
 * static/co-located assets, MDC tags & props, and Mermaid syntax.
 */
export async function check_content(
  site: Site,
  config = 'prophecy.toml',
): Promise<Diagnostic[]> {
  const entries = [...site.entries.values()].flatMap((slugs) => [
    ...slugs.values(),
  ])
  const [extensions, custom_routes] = await Promise.all([
    resolve_site_extensions(site),
    collect_custom_routes(site.root),
  ])
  const results = await Promise.all(
    entries.map((entry) =>
      parse_entry_ast(entry, extensions.comarkPlugins),
    ),
  )
  const parse_errors = results.flatMap(({ diagnostic }) =>
    diagnostic ? [diagnostic] : [],
  )
  const parsed_entries = results.flatMap(({ parsed }) =>
    parsed ? [parsed] : [],
  )
  const headings = new Map(
    parsed_entries.map((item) => [
      entry_key_id(item.entry.locale, item.entry.slug),
      item.headings,
    ]),
  )
  const ctx: _LinkContext = {
    site,
    headings,
    discovery: new Set(discovery_paths(site)),
    custom_routes,
  }
  const entry_diagnostics = parsed_entries.flatMap((item) => [
    ...item.links.flatMap((href) =>
      check_markdown_link(ctx, item.entry, href),
    ),
    ...check_frontmatter_nav_link(
      ctx,
      item.entry,
      'prev',
      item.entry.frontmatter.prev,
    ),
    ...check_frontmatter_nav_link(
      ctx,
      item.entry,
      'next',
      item.entry.frontmatter.next,
    ),
    ...check_entry_assets(site, item),
    ...item.mdc.flatMap((node) =>
      check_mdc_node(
        node,
        item.entry.file,
        extensions.extraTags,
        extensions.allowUnknown,
      ),
    ),
    ...check_mermaid_blocks(item.mermaid, item.entry.file),
    ...check_lineform_blocks(item.lineform, item.entry.file),
  ])

  return [
    ...parse_errors,
    ...check_spec_links(ctx, config),
    ...check_spec_assets(site, config),
    ...entry_diagnostics,
  ]
}

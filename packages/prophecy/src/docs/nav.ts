import { posix } from 'node:path'

import { build_tree, is_order_divider } from '#src/content/tree.ts'
import type { NavNode } from '#src/content/tree.ts'
import { forgeEditUrl } from '#src/docs/forge.ts'
import { localize, path_of } from '#src/i18n.ts'
import type { Path } from '#src/i18n.ts'
import { find_entry } from '#src/resolve.ts'
import type { Collection, Entry, Site } from '#src/resolve.ts'
import { docs_collection_schema } from '#src/spec/schema.ts'
import type {
  DocsCollectionOptions,
  DocsGroupOptions,
} from '#src/spec/schema.ts'

export interface DocsNavNode {
  readonly name: string
  readonly slug: string
  readonly title: string
  readonly href?: Path
  readonly badge?: string
  readonly collapsed?: boolean
  readonly fallback?: boolean
  readonly divider?: string
  readonly children: readonly DocsNavNode[]
}

export interface DocsPageLink {
  readonly title: string
  readonly href: Path
  readonly group?: string
}

export interface DocsBreadcrumb {
  readonly title: string
  readonly href?: Path
}

export interface DocsCollectionTab {
  readonly id: string
  readonly title: string
  readonly href: Path
  readonly active: boolean
}

export interface NavSection {
  readonly label: string
  readonly href: string
}

export interface DocsVersionLink {
  readonly label: string
  readonly url?: string
  readonly current: boolean
}

export interface DocsPageMeta {
  readonly collection?: string
  readonly home?: DocsNavNode
  /**
   * Docs pages outside every collection, listed while inside one.
   */
  readonly pages?: readonly DocsNavNode[]
  readonly collections: readonly DocsCollectionTab[]
  readonly outlines?: Readonly<Record<string, readonly DocsNavNode[]>>
  readonly tree: readonly DocsNavNode[]
  readonly breadcrumbs: readonly DocsBreadcrumb[]
  readonly prev?: DocsPageLink
  readonly next?: DocsPageLink
  readonly editUrl?: string
  readonly versions: readonly DocsVersionLink[]
}

const VIRTUAL_ROOT = '__root__'
const DEFAULT_DOCS_OPTIONS: DocsCollectionOptions =
  docs_collection_schema.parse({ preset: 'docs' })

export function humanize_slug(name: string): string {
  return name
    .split(/[-_]+/)
    .filter(Boolean)
    .map((part) => `${part[0]?.toUpperCase() ?? ''}${part.slice(1)}`)
    .join(' ')
}

function default_entries(site: Site): readonly Entry[] {
  return [...(site.entries.get(site.spec.i18n.default)?.values() ?? [])]
}

/**
 * Returns true when a site activates the docs preset through
 * `[site].preset`, any `preset = "docs"` collection, or any entry with
 * `layout = "docs"`.
 */
export function is_docs_site(site: Site): boolean {
  if (site.spec.site.preset === 'docs') return true
  const has_docs_collection = site.collections.some(
    ({ spec }) => spec.preset === 'docs',
  )

  if (has_docs_collection) return true
  return default_entries(site).some(
    ({ frontmatter }) => frontmatter.layout === 'docs',
  )
}

function collection_preset(
  site: Site,
  id: string | undefined,
): string | undefined {
  return id ? site.spec.collections[id]?.preset : undefined
}

/**
 * Returns true when an individual entry uses the full-width Landing layout.
 */
export function is_landing_entry(entry: Entry): boolean {
  return entry.frontmatter.layout === 'landing'
}

/**
 * Returns true when an individual entry uses the standalone full-width Page
 * layout (`layout = "page"`).
 */
export function is_page_entry(entry: Entry): boolean {
  return entry.frontmatter.layout === 'page'
}

/**
 * Returns true when an individual entry should render inside the Docs
 * layout.
 */
export function is_docs_entry(site: Site, entry: Entry): boolean {
  const { layout } = entry.frontmatter

  if (layout === 'docs') return true
  if (layout !== undefined) return false
  return (
    collection_preset(site, entry.collection) === 'docs' ||
    site.spec.site.preset === 'docs'
  )
}

/**
 * Parses docs-specific collection options with schema defaults.
 */
export function docs_collection_options(
  collection: Collection | undefined,
): DocsCollectionOptions {
  if (!collection) return DEFAULT_DOCS_OPTIONS
  const parsed = docs_collection_schema.safeParse(collection.spec)

  return parsed.success ? parsed.data : DEFAULT_DOCS_OPTIONS
}

function string_prop(value: unknown): string | undefined {
  return typeof value === 'string' && value.length > 0 ? value : undefined
}

function bool_prop(value: unknown): boolean | undefined {
  return typeof value === 'boolean' ? value : undefined
}

function entry_label(entry: Entry, fallback_name: string): string {
  const { nav_title, title } = entry.frontmatter

  return nav_title ?? title ?? humanize_slug(fallback_name)
}

interface _EnrichContext {
  readonly site: Site
  readonly locale: string
  readonly collection?: Collection
  readonly groups: Readonly<Record<string, DocsGroupOptions>>
}

function relative_group_path(
  collection: Collection | undefined,
  slug: string,
): string {
  if (!collection) return slug
  if (slug === collection.id) return '.'
  const prefix = `${collection.id}/`

  return slug.startsWith(prefix) ? slug.slice(prefix.length) : slug
}

function group_config_of(
  ctx: _EnrichContext,
  node: NavNode,
): DocsGroupOptions | undefined {
  const rel = relative_group_path(ctx.collection, node.slug)

  return ctx.groups[rel]
}

function resolve_badge(
  entry: Entry | undefined,
  group: DocsGroupOptions | undefined,
): string | undefined {
  return string_prop(entry?.frontmatter.badge) ?? group?.badge
}

function resolve_collapsed(
  entry: Entry | undefined,
  group: DocsGroupOptions | undefined,
): boolean | undefined {
  const explicit = bool_prop(entry?.frontmatter.collapsed)

  return explicit ?? (group?.collapsed ? true : undefined)
}

function node_flags(
  entry: Entry | undefined,
  fallback: boolean,
  group: DocsGroupOptions | undefined,
): Pick<DocsNavNode, 'badge' | 'collapsed' | 'fallback'> {
  const badge = resolve_badge(entry, group)
  const collapsed = resolve_collapsed(entry, group)

  return {
    ...(badge ? { badge } : {}),
    ...(collapsed !== undefined ? { collapsed } : {}),
    ...(fallback ? { fallback: true } : {}),
  }
}

function resolve_node_title(
  ctx: _EnrichContext,
  node: NavNode,
  entry: Entry | undefined,
  group: DocsGroupOptions | undefined,
): string {
  if (group?.title !== undefined) {
    return localize(ctx.site.spec, group.title, ctx.locale)
  }
  return entry ? entry_label(entry, node.name) : humanize_slug(node.name)
}

function node_href(
  ctx: _EnrichContext,
  node: NavNode,
  has_entry: boolean,
): Pick<DocsNavNode, 'href'> {
  return has_entry
    ? { href: path_of(ctx.site.spec, ctx.locale, node.slug) }
    : {}
}

function node_meta(
  ctx: _EnrichContext,
  node: NavNode,
): Pick<
  DocsNavNode,
  'title' | 'href' | 'badge' | 'collapsed' | 'fallback'
> {
  const found = node.key
    ? find_entry(ctx.site, ctx.locale, node.slug)
    : undefined
  const group = group_config_of(ctx, node)

  return {
    title: resolve_node_title(ctx, node, found?.entry, group),
    ...node_href(ctx, node, Boolean(found)),
    ...node_flags(found?.entry, Boolean(found?.fallback), group),
  }
}

function divider_node(
  parent_slug: string,
  raw: string,
  index: number,
): DocsNavNode {
  const label = raw.slice(3, -3).trim()

  return {
    name: raw,
    slug: `${parent_slug}/__divider_${index}`,
    title: label,
    divider: label,
    children: [],
  }
}

function apply_order_dividers(
  parent_slug: string,
  children: readonly DocsNavNode[],
  order_list: readonly string[] | undefined,
): readonly DocsNavNode[] {
  if (!order_list?.some(is_order_divider)) return children
  const by_name = new Map(children.map((child) => [child.name, child]))
  const placed = new Set<string>()
  const out: DocsNavNode[] = []

  order_list.forEach((item, index) => {
    if (is_order_divider(item)) {
      out.push(divider_node(parent_slug, item, index))
      return
    }
    const child = by_name.get(item)

    if (!child || placed.has(item)) return
    placed.add(item)
    out.push(child)
  })
  for (const child of children) {
    if (!placed.has(child.name)) out.push(child)
  }
  return out
}

function enrich_children(
  ctx: _EnrichContext,
  parent: NavNode,
): readonly DocsNavNode[] {
  const enriched = parent.children.map((child) => enrich_node(ctx, child))
  const rel = relative_group_path(ctx.collection, parent.slug)
  const order_list = ctx.collection?.spec.order?.[rel]

  return apply_order_dividers(parent.slug, enriched, order_list)
}

function enrich_node(ctx: _EnrichContext, node: NavNode): DocsNavNode {
  return {
    name: node.name,
    slug: node.slug,
    ...node_meta(ctx, node),
    children: enrich_children(ctx, node),
  }
}

function strip_virtual_prefix(value: string): string {
  if (value === VIRTUAL_ROOT) return ''
  const prefix = `${VIRTUAL_ROOT}/`

  return value.startsWith(prefix) ? value.slice(prefix.length) : value
}

function unprefix_tree(node: NavNode): NavNode {
  return {
    name: node.name === VIRTUAL_ROOT ? '' : node.name,
    slug: strip_virtual_prefix(node.slug),
    key: node.key ? strip_virtual_prefix(node.key) : undefined,
    prefix: node.prefix,
    children: node.children.map(unprefix_tree),
  }
}

function virtual_root_tree(site: Site): NavNode {
  const keys = default_entries(site)
    .filter(
      (entry) =>
        entry.collection === undefined && is_docs_entry(site, entry),
    )
    .map(({ key }) => `${VIRTUAL_ROOT}/${key}`)

  return unprefix_tree(build_tree(VIRTUAL_ROOT, keys))
}

function root_title(entry: Entry, fallback_title: string): string {
  const { nav_title, title } = entry.frontmatter

  return nav_title ?? title ?? fallback_title
}

function root_leaf(
  site: Site,
  locale: string,
  slug: string,
  fallback_title: string,
): DocsNavNode | undefined {
  const found = find_entry(site, locale, slug)

  if (!found) return undefined
  if (!slug && !is_docs_entry(site, found.entry)) return undefined

  return {
    name: slug || 'index',
    slug,
    title: root_title(found.entry, fallback_title),
    href: path_of(site.spec, locale, slug),
    ...node_flags(found.entry, found.fallback, undefined),
    children: [],
  }
}

/**
 * A collection's localized title, or its humanized id.
 */
export function collection_title(
  site: Site,
  collection: Collection,
  locale: string,
): string {
  if (collection.spec.title) {
    return localize(site.spec, collection.spec.title, locale)
  }
  return humanize_slug(collection.id)
}

/**
 * Builds the localized sidebar navigation tree for a docs collection (or
 * the virtual root tree when `[site].preset = "docs"` without
 * collections).
 */
export function build_docs_tree(
  site: Site,
  locale: string,
  collection_id?: string,
): readonly DocsNavNode[] {
  const collection = find_collection(site, collection_id)
  const raw_tree = collection ? collection.tree : virtual_root_tree(site)
  const fallback_title = collection
    ? collection_title(site, collection, locale)
    : localize(site.spec, site.spec.site.title, locale)
  const overview = raw_tree.key
    ? root_leaf(site, locale, raw_tree.slug, fallback_title)
    : undefined
  const ctx: _EnrichContext = {
    site,
    locale,
    collection,
    groups: docs_collection_options(collection).groups,
  }
  const items = enrich_children(ctx, raw_tree)

  return overview ? [overview, ...items] : items
}

/**
 * Finds the first navigable `href` in DFS order within a docs nav tree.
 */
export function first_clickable_href(
  nodes: readonly DocsNavNode[],
): Path | undefined {
  for (const node of nodes) {
    if (node.href) return node.href
    const nested = first_clickable_href(node.children)

    if (nested) return nested
  }
  return undefined
}

function find_node_by_slug(
  nodes: readonly DocsNavNode[],
  slug: string,
): DocsNavNode | undefined {
  for (const node of nodes) {
    if (node.divider === undefined && node.slug === slug) return node
    const nested = find_node_by_slug(node.children, slug)

    if (nested) return nested
  }
  return undefined
}

function default_docs_redirect(
  site: Site,
  locale: string,
): Path | undefined {
  const first_docs = site.collections.find(
    ({ spec }) => spec.preset === 'docs',
  )

  return first_docs
    ? first_clickable_href(build_docs_tree(site, locale, first_docs.id))
    : undefined
}

function collection_folder_redirect(
  site: Site,
  locale: string,
  collection_id: string,
  clean: string,
): Path | undefined {
  const tree = build_docs_tree(site, locale, collection_id)

  if (clean === collection_id) return first_clickable_href(tree)
  const folder = find_node_by_slug(tree, clean)

  return folder ? first_clickable_href(folder.children) : undefined
}

/**
 * When visiting a folder slug with no index page (e.g. `/docs`), returns
 * the first clickable descendant `href` to redirect to.
 */
export function find_folder_redirect(
  site: Site,
  locale: string,
  slug: string,
): Path | undefined {
  const clean = slug.replace(/^\/+|\/+$/g, '')

  if (!clean) return default_docs_redirect(site, locale)
  const [first = ''] = clean.split('/')
  const collection = site.collections.find(
    ({ id, spec }) => id === first && spec.preset === 'docs',
  )

  return collection
    ? collection_folder_redirect(site, locale, collection.id, clean)
    : undefined
}

interface _FlatItem {
  readonly slug: string
  readonly title: string
  readonly href: Path
  readonly group?: string
}

function flatten_clickable(
  nodes: readonly DocsNavNode[],
  group?: string,
): _FlatItem[] {
  const out: _FlatItem[] = []

  for (const node of nodes) {
    if (node.href) {
      out.push({
        slug: node.slug,
        title: node.title,
        href: node.href,
        ...(group ? { group } : {}),
      })
    }
    if (node.children.length > 0) {
      out.push(...flatten_clickable(node.children, node.title))
    }
  }

  return out
}

function resolve_slug_link(
  site: Site,
  locale: string,
  raw: string,
): DocsPageLink | undefined {
  const clean = raw.replace(/^\/+|\/+$/g, '')
  const found = find_entry(site, locale, clean)

  if (!found) return undefined
  return {
    title: entry_label(found.entry, clean.split('/').at(-1) ?? clean),
    href: path_of(site.spec, locale, clean),
  }
}

function flat_to_page_link(
  item: _FlatItem | undefined,
): DocsPageLink | undefined {
  if (!item) return undefined
  return {
    title: item.title,
    href: item.href,
    ...(item.group ? { group: item.group } : {}),
  }
}

function resolve_link_override(
  site: Site,
  locale: string,
  raw: unknown,
  fallback: _FlatItem | undefined,
): DocsPageLink | undefined {
  if (raw === false) return undefined
  if (typeof raw === 'string') return resolve_slug_link(site, locale, raw)
  return flat_to_page_link(fallback)
}

function neighbors_of(
  flat: readonly _FlatItem[],
  slug: string,
): { readonly prev?: _FlatItem; readonly next?: _FlatItem } {
  const index = flat.findIndex((item) => item.slug === slug)

  if (index === -1) return {}
  return { prev: flat[index - 1], next: flat[index + 1] }
}

function build_pagination(
  site: Site,
  entry: Entry,
  locale: string,
  tree: readonly DocsNavNode[],
  enabled: boolean,
): { readonly prev?: DocsPageLink; readonly next?: DocsPageLink } {
  if (!enabled) return {}
  const around = neighbors_of(flatten_clickable(tree), entry.slug)
  const prev = resolve_link_override(
    site,
    locale,
    entry.frontmatter.prev,
    around.prev,
  )
  const next = resolve_link_override(
    site,
    locale,
    entry.frontmatter.next,
    around.next,
  )

  return { ...(prev ? { prev } : {}), ...(next ? { next } : {}) }
}

function find_trail(
  nodes: readonly DocsNavNode[],
  slug: string,
): DocsNavNode[] | undefined {
  for (const node of nodes) {
    if (node.divider === undefined && node.slug === slug) return [node]
    const child_trail = find_trail(node.children, slug)

    if (child_trail) return [node, ...child_trail]
  }
  return undefined
}

function to_breadcrumb(
  node: DocsNavNode,
  is_last: boolean,
): DocsBreadcrumb {
  return !is_last && node.href
    ? { title: node.title, href: node.href }
    : { title: node.title }
}

function collection_crumb(
  site: Site,
  collection: Collection,
  locale: string,
  entry_slug: string,
): DocsBreadcrumb | undefined {
  if (entry_slug === collection.id) return undefined
  const title = collection_title(site, collection, locale)
  const has_index = Boolean(collection.tree.key)

  return has_index
    ? { title, href: path_of(site.spec, locale, collection.id) }
    : { title }
}

function build_breadcrumbs(
  site: Site,
  entry: Entry,
  locale: string,
  collection: Collection | undefined,
  tree: readonly DocsNavNode[],
  enabled: boolean,
): DocsBreadcrumb[] {
  if (!enabled) return []
  const trail = find_trail(tree, entry.slug) ?? []
  const crumbs = trail.map((node, index) =>
    to_breadcrumb(node, index === trail.length - 1),
  )
  const root = collection
    ? collection_crumb(site, collection, locale, entry.slug)
    : undefined

  return root ? [root, ...crumbs] : crumbs
}

function build_edit_url(
  site: Site,
  entry: Entry,
  enabled: boolean,
): string | undefined {
  const { repo } = site.spec

  if (!repo || !enabled || entry.frontmatter.edit_link === false) {
    return undefined
  }
  const dir = repo.dir.replace(/^\/+|\/+$/g, '')
  const file = entry.file.replace(/\\/g, '/').replace(/^\/+/, '')
  const full_path = dir ? posix.join(dir, file) : file

  return forgeEditUrl(repo, full_path)
}

function build_collection_tabs(
  site: Site,
  locale: string,
  active_id: string | undefined,
  active_tree: readonly DocsNavNode[],
): Pick<DocsPageMeta, 'collections' | 'outlines' | 'home' | 'pages'> {
  const title = localize(site.spec, site.spec.site.title, locale)
  const home = active_id ? root_leaf(site, locale, '', title) : undefined
  const pages = active_id ? root_pages(site, locale) : []
  const outlines: Record<string, readonly DocsNavNode[]> = {}
  const collections = site.collections
    .filter(({ spec }) => spec.preset === 'docs')
    .map((collection) => {
      const active = collection.id === active_id
      const tree = active
        ? active_tree
        : build_docs_tree(site, locale, collection.id)
      const href =
        first_clickable_href(tree) ??
        path_of(site.spec, locale, collection.id)

      if (!active && tree.length > 0) {
        outlines[collection.id] = tree
      }

      return {
        id: collection.id,
        title: collection_title(site, collection, locale),
        href,
        active,
      }
    })

  return {
    collections,
    outlines,
    ...(home ? { home } : {}),
    ...(pages.length > 0 ? { pages } : {}),
  }
}

/**
 * The docs pages that sit at the content root, outside every collection (an
 * overview, an agent guide), without the root index.
 */
function root_pages(site: Site, locale: string): DocsNavNode[] {
  return build_docs_tree(site, locale).filter(
    (node) =>
      node.slug !== '' &&
      node.href !== undefined &&
      node.children.length === 0 &&
      is_root_docs_page(site, locale, node.slug),
  )
}

function is_root_docs_page(
  site: Site,
  locale: string,
  slug: string,
): boolean {
  const found = find_entry(site, locale, slug)

  return found !== undefined && is_docs_entry(site, found.entry)
}

function build_versions(site: Site, locale: string): DocsVersionLink[] {
  return site.spec.versions.map((version) => ({
    label: localize(site.spec, version.label, locale),
    ...(version.url ? { url: version.url } : {}),
    current: version.current,
  }))
}

/**
 * Builds all localized docs-section chrome metadata (sidebar tree,
 * collection outlines, breadcrumbs, prev/next pagination, edit link,
 * versions) for a documentation page without mutating `Site`.
 */
function find_collection(
  site: Site,
  id: string | undefined,
): Collection | undefined {
  return id ? site.collections.find((item) => item.id === id) : undefined
}

export function build_docs_page_meta(
  site: Site,
  entry: Entry,
  locale: string,
): DocsPageMeta {
  const collection = find_collection(site, entry.collection)
  const options = docs_collection_options(collection)
  const tree = build_docs_tree(site, locale, collection?.id)
  const sidebar = build_collection_tabs(site, locale, collection?.id, tree)
  const breadcrumbs = build_breadcrumbs(
    site,
    entry,
    locale,
    collection,
    tree,
    options.breadcrumbs,
  )
  const pagination = build_pagination(
    site,
    entry,
    locale,
    tree,
    options.pagination,
  )
  const editUrl = build_edit_url(site, entry, options.edit_link)
  const versions = build_versions(site, locale)

  return {
    ...(collection ? { collection: collection.id } : {}),
    ...sidebar,
    tree,
    breadcrumbs,
    ...pagination,
    ...(editUrl ? { editUrl } : {}),
    versions,
  }
}

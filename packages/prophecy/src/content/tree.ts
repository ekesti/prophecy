import { parse_segment } from '#src/content/entry.ts'
import type { Segment } from '#src/content/entry.ts'
import { error, warn } from '#src/diagnostics.ts'
import type { Diagnostic } from '#src/diagnostics.ts'
import type { CollectionSpec } from '#src/spec/schema.ts'
import type { CollectionSource } from '#src/spec/validate.ts'

/**
 * A page or folder in a collection's navigation, already ordered.
 */
export interface NavNode {
  /**
   * Slug segment, the name order lists use.
   */
  readonly name: string
  /**
   * Full slug, e.g. `guide/basics`.
   */
  readonly slug: string
  /**
   * Entry key shown for this node: the file, or the folder's index.
   */
  readonly key?: string
  readonly prefix?: number
  readonly children: readonly NavNode[]
}

interface _Folder {
  readonly segment: Segment
  readonly slug: string
  index?: string
  readme?: string
  readonly files: Map<string, string>
  readonly folders: Map<string, _Folder>
}

function folder(segment: Segment, slug: string): _Folder {
  return { segment, slug, files: new Map(), folders: new Map() }
}

function child_folder(parent: _Folder, raw: string): _Folder {
  const existing = parent.folders.get(raw)

  if (existing) return existing

  const segment = parse_segment(raw)
  const created = folder(segment, `${parent.slug}/${segment.name}`)

  parent.folders.set(raw, created)
  return created
}

function insert(root: _Folder, key: string): void {
  const [, ...inner] = key.split('/')
  const leaf = inner.pop() ?? ''
  const parent = inner.reduce(child_folder, root)
  const { name } = parse_segment(leaf)

  if (name === 'index') parent.index = key
  else if (name.toLowerCase() === 'readme') parent.readme = key
  else parent.files.set(leaf, key)
}

type _Order = Readonly<Record<string, readonly string[]>>

function rank(list: readonly string[] | undefined, name: string): number {
  const index = list?.indexOf(name) ?? -1

  return index === -1 ? Number.POSITIVE_INFINITY : index
}

function compare(
  list: readonly string[] | undefined,
): (a: NavNode, b: NavNode) => number {
  return (a, b) =>
    rank(list, a.name) - rank(list, b.name) ||
    (a.prefix ?? Number.POSITIVE_INFINITY) -
      (b.prefix ?? Number.POSITIVE_INFINITY) ||
    a.name.localeCompare(b.name)
}

function relative_path(node_slug: string, id: string): string {
  return node_slug === id ? '.' : node_slug.slice(id.length + 1)
}

function build(node: _Folder, id: string, order: _Order): NavNode {
  const files = [...node.files.entries()].map(([raw, key]): NavNode => {
    const { name, prefix } = parse_segment(raw)

    return { name, slug: `${node.slug}/${name}`, key, prefix, children: [] }
  })
  const folders = [...node.folders.values()].map((child) =>
    build(child, id, order),
  )
  const list = order[relative_path(node.slug, id)]

  return {
    name: node.segment.name,
    slug: node.slug,
    key: node.index ?? node.readme,
    prefix: node.segment.prefix,
    children: [...files, ...folders].toSorted(compare(list)),
  }
}

/**
 * Builds the ordered navigation of a collection from its entry keys.
 */
export function build_tree(
  id: string,
  keys: readonly string[],
  order: _Order = {},
): NavNode {
  const root = folder(parse_segment(id), id)

  for (const key of keys) insert(root, key)

  return build(root, id, order)
}

function find_folder(tree: NavNode, path: string): NavNode | undefined {
  if (path === '.') return tree

  return path
    .split('/')
    .reduce<NavNode | undefined>(
      (node, name) =>
        node?.children.find(
          (child) => child.name === name && child.children.length > 0,
        ),
      tree,
    )
}

const ORDER_DIVIDER = /^---.*---$/

/**
 * Returns true when an `[order]` list item is a visual section divider
 * marker such as `"---Getting Started---"` or `"------"`.
 */
export function is_order_divider(name: string): boolean {
  return ORDER_DIVIDER.test(name)
}

function check_list(
  node: NavNode,
  names: readonly string[],
  where: Pick<Diagnostic, 'file' | 'path'>,
): Diagnostic[] {
  const entries = names.filter((name) => !is_order_divider(name))
  const known = new Set(node.children.map(({ name }) => name))
  const unknown = entries.filter((name) => !known.has(name))
  const repeated = entries.filter(
    (name, index) => entries.indexOf(name) !== index,
  )
  const prefixes = entries
    .map((name) => node.children.find((child) => child.name === name))
    .map((child) => child?.prefix)
    .filter((prefix) => prefix !== undefined)
  const contradicts = prefixes.some(
    (prefix, index) => index > 0 && prefix < (prefixes[index - 1] ?? 0),
  )

  return [
    ...unknown.map((name) => error(`"${name}" matches no entry`, where)),
    ...repeated.map((name) => error(`"${name}" is listed twice`, where)),
    ...(contradicts
      ? [warn('File prefixes order these entries differently', where)]
      : []),
  ]
}

/**
 * Reports order lists that name missing folders or entries.
 */
export function check_order(
  tree: NavNode,
  collection: CollectionSpec,
  source: CollectionSource | undefined,
): Diagnostic[] {
  return Object.entries(collection.order ?? {}).flatMap(([path, names]) => {
    const where = {
      file: source?.file,
      path: [source?.path, 'order', `"${path}"`].filter(Boolean).join('.'),
    }
    const node = find_folder(tree, path)

    return node
      ? check_list(node, names, where)
      : [error(`No folder "${path}" in this collection`, where)]
  })
}

export { coverage, find_entry, resolve_site } from '#src/resolve.ts'
export { locale_chain, localize, path_of } from '#src/i18n.ts'
export { load_spec } from '#src/spec/load.ts'
export { slug_of } from '#src/content/entry.ts'
export { has_errors } from '#src/diagnostics.ts'

export type {
  Collection,
  Coverage,
  Entry,
  Found,
  Resolution,
  ResolveOptions,
  Site,
} from '#src/resolve.ts'
export type { NavNode } from '#src/content/tree.ts'
export type { Diagnostic, Level } from '#src/diagnostics.ts'
export type {
  CollectionSpec,
  Frontmatter,
  Icon,
  Localized,
  Spec,
} from '#src/spec/schema.ts'

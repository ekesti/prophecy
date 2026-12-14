export {
  delocalize_path as delocalizePath,
  locale_chain as localeChain,
  locale_of as localeOf,
  localize,
  path_of as pathOf,
} from '#src/i18n.ts'
export type { I18nSpec, Path, SpecLike } from '#src/i18n.ts'
export {
  delocalize,
  get_i18n as getI18n,
  get_locale as getLocale,
  href,
  lookup_string as lookupString,
  register_runtime as registerRuntime,
  resolve_string as resolveString,
  with_runtime as withRuntime,
} from '#src/runtime.ts'
export type {
  ProphecyRuntime,
  StringCatalog,
  StringTable,
} from '#src/runtime.ts'
export {
  extract_placeholders as extractPlaceholders,
  format_template as formatTemplate,
  strings,
} from '#src/strings/define.ts'
export type {
  Placeholders,
  StringCaller,
  StringsOf,
  StringTree,
  TemplateParams,
} from '#src/strings/define.ts'
export { search_docs as searchDocs } from '#src/docs/search-client.ts'
export type {
  SearchHit,
  SearchOptions,
  SearchRange,
  SearchRecord,
  SearchSection,
} from '#src/docs/search-client.ts'
export { docsStrings } from '#src/docs/strings.ts'
export type { TocItem } from '#src/docs/markdown.ts'
export type {
  DocsBreadcrumb,
  DocsCollectionTab,
  DocsNavLink,
  DocsNavNode,
  DocsPageLink,
  DocsPageMeta,
  DocsVersionLink,
} from '#src/docs/nav.ts'

export {
  parse_doc_markdown as parseDocMarkdown,
  rewrite_md_links as rewriteMdLinks,
  shiki_highlight as shikiHighlight,
} from '#src/docs/markdown.ts'
export type {
  ParseDocOptions,
  ParsedDoc,
  RepoLinkConfig,
  TocItem,
} from '#src/docs/markdown.ts'
export {
  build_docs_page_meta as buildDocsPageMeta,
  build_docs_tree as buildDocsTree,
  docs_collection_options as docsCollectionOptions,
  find_folder_redirect as findFolderRedirect,
  first_clickable_href as firstClickableHref,
  humanize_slug as humanizeSlug,
  is_docs_entry as isDocsEntry,
  is_docs_site as isDocsSite,
} from '#src/docs/nav.ts'
export type {
  DocsBreadcrumb,
  DocsCollectionTab,
  DocsNavLink,
  DocsNavNode,
  DocsPageLink,
  DocsPageMeta,
  DocsVersionLink,
} from '#src/docs/nav.ts'
export { build_search_index as buildSearchIndex } from '#src/docs/search.ts'
export { search_docs as searchDocs } from '#src/docs/search-client.ts'
export type {
  SearchHit,
  SearchOptions,
  SearchRange,
  SearchRecord,
  SearchSection,
} from '#src/docs/search-client.ts'
export { docsStrings } from '#src/docs/strings.ts'
export type { DocsCollectionOptions } from '#src/spec/schema.ts'

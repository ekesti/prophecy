export { defineConfig } from '#src/config.ts'
export type { KitConfig, ProphecyConfig } from '#src/config.ts'
export { staticAdapter } from '#src/engine/adapter.ts'
export {
  run_build as runBuild,
  run_dev as runDev,
  run_preview as runPreview,
  run_sync as runSync,
} from '#src/engine/run.ts'
export type {
  BuildOptions,
  EngineOptions,
  ServerOptions,
} from '#src/engine/run.ts'
export {
  check_data_refs as checkDataRefs,
  collect_site_data as collectSiteData,
  extract_data_from_source as extractDataFromSource,
} from '#src/data/collect.ts'
export type { DeclaredData } from '#src/data/collect.ts'
export { data } from '#src/data/define.ts'
export type { DataContext, DefinedData } from '#src/data/define.ts'
export {
  data_coverage as dataCoverage,
  deep_merge as deepMerge,
  find_data as findData,
  require_data as requireData,
} from '#src/data/resolve.ts'
export type {
  DataCoverage,
  DataSchema,
  FoundData,
} from '#src/data/resolve.ts'
export type { DataFile, DataRecord, DataStore } from '#src/data/read.ts'
export {
  coverage,
  find_entry as findEntry,
  load_site as loadSite,
  resolve_site as resolveSite,
} from '#src/resolve.ts'
export {
  discovery_paths as discoveryPaths,
  site_paths as sitePaths,
} from '#src/paths.ts'
export {
  absolute_url as absoluteUrl,
  build_page_seo as buildPageSeo,
  entry_markdown_path as entryMarkdownPath,
  normalize_og_locale as normalizeOgLocale,
  resolve_icons as resolveIcons,
  serialize_json_ld as serializeJsonLd,
} from '#src/seo.ts'
export type {
  BuildPageSeoOptions,
  PageSeo,
  SeoAlternate,
  SeoArticle,
  SeoBreadcrumb,
  SeoIcon,
  SeoOpenGraph,
  SeoTwitter,
} from '#src/seo.ts'
export {
  render_entry_markdown as renderEntryMarkdown,
  render_llms_full_txt as renderLlmsFullTxt,
  render_llms_txt as renderLlmsTxt,
  render_robots_txt as renderRobotsTxt,
  render_rss_feed as renderRssFeed,
  render_sitemap_xml as renderSitemapXml,
} from '#src/seo-routes.ts'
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
  get_site as getSite,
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
  check_strings as checkStrings,
  collect_site_strings as collectSiteStrings,
  extract_strings_from_source as extractStringsFromSource,
  string_coverage as stringCoverage,
} from '#src/strings/collect.ts'
export type {
  DeclaredString,
  StringCoverage,
} from '#src/strings/collect.ts'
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
export { load_spec as loadSpec } from '#src/spec/load.ts'
export { slug_of as slugOf } from '#src/content/entry.ts'
export { parse_markdown as parseMarkdown } from '#src/content/markdown.ts'
export {
  format_diagnostic as formatDiagnostic,
  has_errors as hasErrors,
} from '#src/diagnostics.ts'

export {
  load_page_benchmarks as loadPageBenchmarks,
  resolve_benchmark_path as resolveBenchmarkPath,
} from '#src/docs/benchmark-data.ts'
export type { BenchmarkDataset } from '#src/docs/components/benchmark/model.ts'
export {
  parse_doc_markdown as parseDocMarkdown,
  rewrite_md_links as rewriteMdLinks,
  syntax_highlight as syntaxHighlight,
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
  is_landing_entry as isLandingEntry,
} from '#src/docs/nav.ts'
export type {
  DocsBreadcrumb,
  DocsCollectionTab,
  DocsNavNode,
  DocsPageLink,
  DocsPageMeta,
  DocsVersionLink,
  NavSection,
} from '#src/docs/nav.ts'
export { build_search_index as buildSearchIndex } from '#src/docs/search.ts'
export {
  build_site_footer as buildSiteFooter,
  build_site_nav as buildSiteNav,
} from '#src/docs/site.ts'
export { search_docs as searchDocs } from '#src/docs/search-client.ts'
export type {
  SearchHit,
  SearchOptions,
  SearchRange,
  SearchRecord,
  SearchSection,
} from '#src/docs/search-client.ts'
export { docsStrings } from '#src/docs/strings.ts'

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
  DocsCollectionOptions,
  Frontmatter,
  Icon,
  Localized,
  SeoSpec,
  SiteLogo,
  Spec,
} from '#src/spec/schema.ts'

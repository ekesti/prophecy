export { defineConfig } from '#src/config'
export type {
  KitConfig,
  ProphecyConfig,
  ProphecyMarkdownConfig,
} from '#src/config'
export {
  defineBrand,
  definePlugin,
  PROPHECY_PAGE_DATA_KEY,
  PROPHECY_SLOT_NAMES,
} from '#src/plugin'
export type {
  LoadedBrand,
  ProphecyBrandDefaults,
  ProphecyBrandFonts,
  ProphecyBrandLayer,
  ProphecyPageDataContext,
  ProphecyPlugin,
  ProphecySlotName,
  ProphecySlots,
} from '#src/plugin'
export { staticAdapter } from '#src/engine/adapter'
export {
  run_build as runBuild,
  run_dev as runDev,
  run_preview as runPreview,
  run_sync as runSync,
} from '#src/engine/run'
export type {
  BuildOptions,
  EngineOptions,
  ServerOptions,
} from '#src/engine/run'
export {
  check_data_refs as checkDataRefs,
  collect_site_data as collectSiteData,
} from '#src/data/collect'
export type { DeclaredData } from '#src/data/collect'
export { data } from '#src/data/define'
export type { DataContext, DefinedData } from '#src/data/define'
export {
  data_coverage as dataCoverage,
  deep_merge as deepMerge,
  find_data as findData,
  require_data as requireData,
} from '#src/data/resolve'
export type { DataCoverage, DataSchema, FoundData } from '#src/data/resolve'
export type { DataFile, DataRecord, DataStore } from '#src/data/read'
export {
  coverage,
  find_entry as findEntry,
  load_site as loadSite,
  resolve_site as resolveSite,
} from '#src/resolve'
export {
  discovery_paths as discoveryPaths,
  site_paths as sitePaths,
} from '#src/paths'
export {
  absolute_url as absoluteUrl,
  build_page_seo as buildPageSeo,
  entry_markdown_path as entryMarkdownPath,
  normalize_og_locale as normalizeOgLocale,
  resolve_icons as resolveIcons,
  serialize_json_ld as serializeJsonLd,
} from '#src/seo'
export type {
  BuildPageSeoOptions,
  PageSeo,
  SeoAlternate,
  SeoArticle,
  SeoBreadcrumb,
  SeoIcon,
  SeoOpenGraph,
  SeoTwitter,
} from '#src/seo'
export {
  append_vary_accept as appendVaryAccept,
  build_markdown_pages as buildMarkdownPages,
  is_negotiable_markdown_path as isNegotiableMarkdownPath,
  markdown_entry_key as markdownEntryKey,
  negotiate_markdown_response as negotiateMarkdownResponse,
  prefers_markdown as prefersMarkdown,
  render_entry_markdown as renderEntryMarkdown,
  render_llms_full_txt as renderLlmsFullTxt,
  render_llms_txt as renderLlmsTxt,
  render_robots_txt as renderRobotsTxt,
  render_rss_feed as renderRssFeed,
  render_sitemap_xml as renderSitemapXml,
} from '#src/seo-routes'
export type { NegotiateMarkdownOptions } from '#src/seo-routes'
export {
  delocalize_path as delocalizePath,
  locale_chain as localeChain,
  locale_of as localeOf,
  localize,
  path_of as pathOf,
} from '#src/i18n'
export type { I18nSpec, Path, SpecLike } from '#src/i18n'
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
} from '#src/runtime'
export type {
  ProphecyRuntime,
  StringCatalog,
  StringTable,
} from '#src/runtime'
export {
  check_strings as checkStrings,
  collect_site_strings as collectSiteStrings,
  string_coverage as stringCoverage,
} from '#src/strings/collect'
export type { DeclaredString, StringCoverage } from '#src/strings/collect'
export {
  extract_placeholders as extractPlaceholders,
  format_template as formatTemplate,
  strings,
} from '#src/strings/define'
export type {
  Placeholders,
  StringCaller,
  StringsOf,
  StringTree,
  TemplateParams,
} from '#src/strings/define'
export { load_spec as loadSpec } from '#src/spec/load'
export {
  asset_mime_type as assetMimeType,
  ASSET_EXTENSIONS,
  resolve_relative_asset_url as resolveRelativeAssetUrl,
  scan_content_assets as scanContentAssets,
} from '#src/content/assets'
export { slug_of as slugOf } from '#src/content/entry'
export { read_git_last_updated as readGitLastUpdated } from '#src/content/git'
export { parse_markdown as parseMarkdown } from '#src/content/markdown'
export type { ParseMarkdownOptions } from '#src/content/markdown'
export { is_order_divider as isOrderDivider } from '#src/content/tree'
export { check_content as checkContent } from '#src/commands/check-content'
export { init_site as initSite } from '#src/commands/init'
export type { InitSiteOptions, InitSiteResult } from '#src/commands/init'
export {
  format_diagnostic as formatDiagnostic,
  has_errors as hasErrors,
} from '#src/diagnostics'

export {
  detectForge,
  forgeBlobUrl,
  forgeEditUrl,
  forgeLabel,
} from '#src/docs/forge'
export type { ForgeKind, ForgeRepo } from '#src/docs/forge'
export {
  parse_doc_markdown as parseDocMarkdown,
  preprocess_markdown as preprocessMarkdown,
  rewrite_md_links as rewriteMdLinks,
  syntax_highlight as syntaxHighlight,
  validate_mermaid as validateMermaid,
} from '#src/docs/markdown'
export type {
  ParseDocOptions,
  ParsedDoc,
  RepoLinkConfig,
  TocItem,
} from '#src/docs/markdown'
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
  is_page_entry as isPageEntry,
} from '#src/docs/nav'
export type {
  DocsBreadcrumb,
  DocsCollectionTab,
  DocsNavNode,
  DocsPageLink,
  DocsPageMeta,
  DocsVersionLink,
  NavSection,
} from '#src/docs/nav'
export { build_search_index as buildSearchIndex } from '#src/docs/search'
export {
  build_site_banner as buildSiteBanner,
  build_site_footer as buildSiteFooter,
  build_site_nav as buildSiteNav,
  build_site_social as buildSiteSocial,
} from '#src/docs/site'
export {
  create_search_index as createSearchIndex,
  search_docs as searchDocs,
} from '#src/docs/search-client'
export type {
  SearchHit,
  SearchIndex,
  SearchOptions,
  SearchRange,
  SearchRecord,
  SearchSection,
} from '#src/docs/search-client'
export { docsStrings } from '#src/docs/strings'

export type {
  Collection,
  Coverage,
  Entry,
  Found,
  Resolution,
  ResolveOptions,
  Site,
} from '#src/resolve'
export type { NavNode } from '#src/content/tree'
export type { Diagnostic, Level } from '#src/diagnostics'
export type {
  BannerSpec,
  BrandConfig,
  CollectionSpec,
  DocsCollectionOptions,
  DocsGroupOptions,
  Frontmatter,
  HeadTag,
  Icon,
  Localized,
  SeoSpec,
  SiteLogo,
  SocialLink,
  Spec,
  ThemeBrand,
} from '#src/spec/schema'

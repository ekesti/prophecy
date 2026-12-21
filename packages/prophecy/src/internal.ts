/**
 * Internal server & app-route helpers consumed by Prophecy's generated
 * SvelteKit routes and virtual server module. Not part of the public semver
 * contract.
 *
 * @internal
 */
export {
  check_data_refs as checkDataRefs,
  collect_site_data as collectSiteData,
} from '#src/data/collect'
export {
  check_strings as checkStrings,
  collect_site_strings as collectSiteStrings,
} from '#src/strings/collect'
export { resolve_relative_asset_url as resolveRelativeAssetUrl } from '#src/content/assets'
export { parse_markdown as parseMarkdown } from '#src/content/markdown'
export { parse_doc_markdown as parseDocMarkdown } from '#src/docs/markdown'
export {
  build_docs_page_meta as buildDocsPageMeta,
  docs_collection_options as docsCollectionOptions,
  find_folder_redirect as findFolderRedirect,
  is_docs_entry as isDocsEntry,
  is_docs_site as isDocsSite,
  is_landing_entry as isLandingEntry,
  is_page_entry as isPageEntry,
} from '#src/docs/nav'
export {
  build_site_banner as buildSiteBanner,
  build_site_footer as buildSiteFooter,
  build_site_nav as buildSiteNav,
  build_site_social as buildSiteSocial,
} from '#src/docs/site'
export { locale_of as localeOf } from '#src/i18n'
export {
  lookup_string as lookupString,
  register_runtime as registerRuntime,
} from '#src/runtime'
export {
  build_page_seo as buildPageSeo,
  resolve_icons as resolveIcons,
} from '#src/seo'
export {
  append_vary_accept as appendVaryAccept,
  is_negotiable_markdown_path as isNegotiableMarkdownPath,
  markdown_entry_key as markdownEntryKey,
  negotiate_markdown_response as negotiateMarkdownResponse,
  render_entry_markdown as renderEntryMarkdown,
  render_llms_full_txt as renderLlmsFullTxt,
  render_llms_txt as renderLlmsTxt,
  render_robots_txt as renderRobotsTxt,
  render_rss_feed as renderRssFeed,
  render_sitemap_xml as renderSitemapXml,
} from '#src/seo-routes'

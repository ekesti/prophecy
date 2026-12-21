export { defineConfig as config } from '#src/config'
export type {
  KitConfig,
  ProphecyConfig as Config,
  ProphecyMarkdownConfig as MarkdownConfig,
} from '#src/config'
export {
  defineBrand as brand,
  definePlugin as plugin,
  PROPHECY_PAGE_DATA_KEY as PAGE_DATA,
  PROPHECY_SLOT_NAMES as SLOTS,
} from '#src/plugin'
export type {
  ProphecyBrandDefaults as BrandDefaults,
  ProphecyBrandFonts as BrandFonts,
  ProphecyBrandLayer as Brand,
  ProphecyPageDataContext as PageDataContext,
  ProphecyPlugin as Plugin,
  ProphecySlotName as SlotName,
  ProphecySlots as Slots,
} from '#src/plugin'
export {
  run_build as build,
  run_dev as dev,
  run_preview as preview,
  run_sync as sync,
} from '#src/engine/run'
export type {
  BuildOptions,
  EngineOptions,
  ServerOptions,
} from '#src/engine/run'
export { data } from '#src/data/define'
export type { DataContext, DefinedData } from '#src/data/define'
export type { DataFile, DataRecord, DataStore } from '#src/data/read'
export {
  coverage,
  find_entry as entry,
  load_site as load,
  resolve_site as resolve,
} from '#src/resolve'
export type {
  Collection,
  Coverage,
  Entry,
  Found,
  Resolution,
  ResolveOptions,
  Site,
} from '#src/resolve'
export { localize, path_of as path } from '#src/i18n'
export type { I18nSpec, Path, SpecLike } from '#src/i18n'
export {
  delocalize,
  get_locale as locale,
  get_site as site,
  href,
} from '#src/runtime'
export type { StringCatalog, StringTable } from '#src/runtime'
export { strings } from '#src/strings/define'
export type {
  Placeholders,
  StringCaller,
  StringsOf,
  StringTree,
  TemplateParams,
} from '#src/strings/define'
export type { NavNode } from '#src/content/tree'
export type { Diagnostic, Level } from '#src/diagnostics'
export type { TocItem } from '#src/docs/markdown'
export type { NavSection } from '#src/docs/nav'
export type { PageSeo, SeoBreadcrumb, SeoIcon } from '#src/seo'
export type { DeclaredString } from '#src/strings/collect'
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

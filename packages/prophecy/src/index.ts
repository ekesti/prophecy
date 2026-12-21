export { defineConfig as config } from './config'
export type {
  KitConfig,
  ProphecyConfig as Config,
  ProphecyMarkdownConfig as MarkdownConfig,
} from './config'
export {
  defineBrand as brand,
  definePlugin as plugin,
  PROPHECY_PAGE_DATA_KEY as PAGE_DATA,
  PROPHECY_SLOT_NAMES as SLOTS,
} from './plugin'
export type {
  ProphecyBrandDefaults as BrandDefaults,
  ProphecyBrandFonts as BrandFonts,
  ProphecyBrandLayer as Brand,
  ProphecyPageDataContext as PageDataContext,
  ProphecyPlugin as Plugin,
  ProphecySlotName as SlotName,
  ProphecySlots as Slots,
} from './plugin'
export {
  run_build as build,
  run_dev as dev,
  run_preview as preview,
  run_sync as sync,
} from './engine/run'
export type {
  BuildOptions,
  EngineOptions,
  ServerOptions,
} from './engine/run'
export { data } from './data/define'
export type { DataContext, DefinedData } from './data/define'
export type { DataFile, DataRecord, DataStore } from './data/read'
export {
  coverage,
  find_entry as entry,
  load_site as load,
  resolve_site as resolve,
} from './resolve'
export type {
  Collection,
  Coverage,
  Entry,
  Found,
  Resolution,
  ResolveOptions,
  Site,
} from './resolve'
export { localize, path_of as path } from './i18n'
export type { I18nSpec, Path, SpecLike } from './i18n'
export {
  delocalize,
  get_locale as locale,
  get_site as site,
  href,
} from './runtime'
export type { StringCatalog, StringTable } from './runtime'
export { strings } from './strings/define'
export type {
  Placeholders,
  StringCaller,
  StringsOf,
  StringTree,
  TemplateParams,
} from './strings/define'
export type { NavNode } from './content/tree'
export type { Diagnostic, Level } from './diagnostics'
export type { TocItem } from './docs/markdown'
export type { NavSection } from './docs/nav'
export type { PageSeo, SeoBreadcrumb, SeoIcon } from './seo'
export type { DeclaredString } from './strings/collect'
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
} from './spec/schema'

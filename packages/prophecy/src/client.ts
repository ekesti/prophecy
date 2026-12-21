export { localize, path_of as path } from './i18n'
export type { I18nSpec, Path, SpecLike } from './i18n'
export {
  delocalize,
  get_i18n as i18n,
  get_locale as locale,
  href,
  PROPHECY_PAGE_DATA_KEY as PAGE_DATA,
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

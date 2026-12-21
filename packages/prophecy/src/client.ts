export { localize, path_of as path } from '#src/i18n'
export type { I18nSpec, Path, SpecLike } from '#src/i18n'
export {
  delocalize,
  get_i18n as i18n,
  get_locale as locale,
  href,
  PROPHECY_PAGE_DATA_KEY as PAGE_DATA,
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

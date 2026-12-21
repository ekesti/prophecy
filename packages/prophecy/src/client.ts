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
  href,
  lookup_string as lookupString,
  PROPHECY_PAGE_DATA_KEY,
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

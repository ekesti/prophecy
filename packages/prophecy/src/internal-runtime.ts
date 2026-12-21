/**
 * Internal browser-pure helpers consumed by `virtual:prophecy/runtime` and
 * Prophecy's built-in app layout. Not part of the public semver contract.
 *
 * @internal
 */
export { serializeHeadScript } from './docs/shell'
export {
  delocalize_path as delocalizePath,
  locale_of as localeOf,
  path_of as pathOf,
} from './i18n'
export {
  lookup_string as lookupString,
  register_runtime as registerRuntime,
} from './runtime'

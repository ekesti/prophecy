import { strings } from '#src/strings/define.ts'

/**
 * Built-in translatable UI chrome strings for the Prophecy docs preset.
 * Override per locale via `content/<locale>/_strings.toml` under
 * `[docs.*]`.
 */
export const docsStrings = strings('docs', {
  search: {
    button: 'Search',
    placeholder: 'Search documentation…',
    empty: 'Type to search documentation',
    noResults: 'No results for "{query}"',
    shortcut: '/',
    close: 'Close search',
    navigate: 'Navigate',
    select: 'Select',
  },
  nav: {
    menu: 'Open menu',
    closeMenu: 'Close menu',
    sidebar: 'Documentation navigation',
    breadcrumb: 'Breadcrumb',
    collections: 'Collections',
    more: 'More',
    languages: 'Language',
    versions: 'Version',
    skipToContent: 'Skip to content',
  },
  toc: {
    title: 'On this page',
    onThisPage: 'On this page',
  },
  field: {
    required: 'Required',
    deprecated: 'Deprecated',
    defaultValue: 'Default',
  },
  page: {
    previous: 'Previous',
    next: 'Next',
    editPage: 'Edit this page',
    untranslated: 'This page is not yet translated into this language.',
    viewOriginal: 'View original',
    copyCode: 'Copy',
    copied: 'Copied',
    copyFailed: 'Copy failed',
    copyHeadingLink: 'Copy link to section',
    viewSource: 'Source',
    viewDiagram: 'Diagram',
  },
  theme: {
    toggle: 'Toggle color scheme',
    light: 'Light',
    dark: 'Dark',
  },
  footer: {
    label: 'Site footer',
    builtWith: 'Built with Prophecy',
    repository: 'Repository',
  },
  callout: {
    note: 'Note',
    info: 'Info',
    tip: 'Tip',
    important: 'Important',
    warning: 'Warning',
    caution: 'Caution',
    danger: 'Danger',
  },
  error: {
    notFoundTitle: 'Page not found',
    notFoundBody:
      'The page you are looking for does not exist or may have been moved.',
    genericTitle: 'Something went wrong',
    genericBody: 'An unexpected error occurred while loading this page.',
    goHome: 'Back to home',
    searchDocs: 'Search docs',
    explore: 'Explore sections',
  },
})

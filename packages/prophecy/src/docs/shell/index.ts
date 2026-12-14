import DocsBreadcrumbs from './docs-breadcrumbs.svelte'
import DocsHeader from './docs-header.svelte'
import DocsLayout from './docs-layout.svelte'
import DocsPagination from './docs-pagination.svelte'
import DocsSearch from './docs-search.svelte'
import DocsSidebar from './docs-sidebar.svelte'
import DocsToc from './docs-toc.svelte'
import LocaleSwitcher from './locale-switcher.svelte'
import SidebarTree from './sidebar-tree.svelte'
import ThemeToggle from './theme-toggle.svelte'
import VersionSwitcher from './version-switcher.svelte'

export type {
  DocsLocaleLink,
  DocsRepoConfig,
  DocsThemeConfig,
  ResolvedTheme,
  SnippetSegment,
  ThemeScheme,
} from './helpers.ts'

/**
 * Prophecy Docs shell component bundle.
 */
export const docsShell = {
  DocsLayout,
  DocsHeader,
  DocsSidebar,
  SidebarTree,
  DocsToc,
  DocsSearch,
  DocsPagination,
  DocsBreadcrumbs,
  ThemeToggle,
  LocaleSwitcher,
  VersionSwitcher,
} as const

export {
  DocsBreadcrumbs,
  DocsHeader,
  DocsLayout,
  DocsPagination,
  DocsSearch,
  DocsSidebar,
  DocsToc,
  LocaleSwitcher,
  SidebarTree,
  ThemeToggle,
  VersionSwitcher,
}

import DocsBreadcrumbs from './docs-breadcrumbs.svelte'
import DocsLayout from './docs-layout.svelte'
import DocsPagination from './docs-pagination.svelte'
import DocsSearch from './docs-search.svelte'
import DocsSidebar from './docs-sidebar.svelte'
import DocsToc from './docs-toc.svelte'
import ErrorPage from './error-page.svelte'
import LandingLayout from './landing-layout.svelte'
import LocaleSwitcher from './locale-switcher.svelte'
import NavRail from './nav-rail.svelte'
import { getDocsShellState, setDocsShellState } from './shell-state.ts'
import SidebarTree from './sidebar-tree.svelte'
import SiteFooter from './site-footer.svelte'
import SiteShell from './site-shell.svelte'
import ThemeToggle from './theme-toggle.svelte'
import VersionSwitcher from './version-switcher.svelte'

export type {
  DocsFooterConfig,
  DocsFooterGroup,
  DocsFooterLink,
  DocsLocaleLink,
  DocsRepoConfig,
  DocsThemeConfig,
  DocsThemeFonts,
  ResolvedTheme,
  SnippetSegment,
  ThemeScheme,
} from './helpers.ts'
export type { DocsShellState } from './shell-state.ts'

/**
 * Prophecy Docs shell component bundle.
 */
export const docsShell = {
  SiteShell,
  NavRail,
  SiteFooter,
  LandingLayout,
  DocsLayout,
  DocsSidebar,
  SidebarTree,
  DocsToc,
  ErrorPage,
  DocsSearch,
  DocsPagination,
  DocsBreadcrumbs,
  ThemeToggle,
  LocaleSwitcher,
  VersionSwitcher,
} as const

export {
  DocsBreadcrumbs,
  DocsLayout,
  DocsPagination,
  DocsSearch,
  DocsSidebar,
  DocsToc,
  ErrorPage,
  getDocsShellState,
  LandingLayout,
  LocaleSwitcher,
  NavRail,
  setDocsShellState,
  SidebarTree,
  SiteFooter,
  SiteShell,
  ThemeToggle,
  VersionSwitcher,
}

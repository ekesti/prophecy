import { getContext, setContext } from 'svelte'

import type { TocItem } from '../markdown'

const SHELL_STATE_KEY = Symbol('prophecy.docs-shell-state')

export interface DocsShellState {
  readonly menuOpen: boolean
  readonly searchOpen: boolean
  readonly toc?: readonly TocItem[]
  setMenuOpen(open: boolean): void
  toggleMenu(): void
  closeMenu(): void
  setSearchOpen(open: boolean): void
  openSearch(): void
  setToc?(items: readonly TocItem[] | undefined): void
}

export function setDocsShellState(state: DocsShellState): DocsShellState {
  return setContext(SHELL_STATE_KEY, state)
}

export function getDocsShellState(): DocsShellState | undefined {
  return getContext<DocsShellState | undefined>(SHELL_STATE_KEY)
}

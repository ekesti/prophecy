import { getContext, setContext } from 'svelte'

const SHELL_STATE_KEY = Symbol('prophecy.docs-shell-state')

export interface DocsShellState {
  readonly menuOpen: boolean
  readonly hasSidebar?: boolean
  setMenuOpen(open: boolean): void
  toggleMenu(): void
  closeMenu(): void
  registerSidebar?(): () => void
}

export function setDocsShellState(state: DocsShellState): DocsShellState {
  return setContext(SHELL_STATE_KEY, state)
}

export function getDocsShellState(): DocsShellState | undefined {
  return getContext<DocsShellState | undefined>(SHELL_STATE_KEY)
}

import { createClipboard, writeClipboard } from './clipboard.ts'
import Dropdown from './dropdown.svelte'
import FooterShell from './footer-shell.svelte'
import GithubIcon from './github-icon.svelte'
import KbdChip from './kbd-chip.svelte'
import SearchTrigger from './search-trigger.svelte'
import TopbarShell from './topbar-shell.svelte'

export type {
  ClipboardController,
  ClipboardHost,
  ClipboardOptions,
} from './clipboard.ts'

/**
 * Generic Prophecy UI primitive bundle shared by docs and custom sites.
 */
export const prophecyUi = {
  TopbarShell,
  FooterShell,
  SearchTrigger,
  GithubIcon,
  KbdChip,
  Dropdown,
} as const

export {
  createClipboard,
  Dropdown,
  FooterShell,
  GithubIcon,
  KbdChip,
  SearchTrigger,
  TopbarShell,
  writeClipboard,
}

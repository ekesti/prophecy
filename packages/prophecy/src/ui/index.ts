import { createClipboard, writeClipboard } from './clipboard.ts'
import Dropdown from './dropdown.svelte'
import FooterShell from './footer-shell.svelte'
import GithubIcon from './github-icon.svelte'
import KbdChip from './kbd-chip.svelte'
import SearchTrigger from './search-trigger.svelte'
import SeoHead from './seo-head.svelte'
import { escapeJsonLd, jsonLdScriptTag } from './seo-head.ts'
import TopbarShell from './topbar-shell.svelte'

export type {
  ClipboardController,
  ClipboardHost,
  ClipboardOptions,
} from './clipboard.ts'
export type {
  SeoAlternate,
  SeoArticle,
  SeoHeadProps,
  SeoIcon,
  SeoOpenGraph,
  SeoTwitter,
} from './seo-head.ts'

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
  SeoHead,
} as const

export {
  createClipboard,
  Dropdown,
  escapeJsonLd,
  FooterShell,
  GithubIcon,
  jsonLdScriptTag,
  KbdChip,
  SearchTrigger,
  SeoHead,
  TopbarShell,
  writeClipboard,
}

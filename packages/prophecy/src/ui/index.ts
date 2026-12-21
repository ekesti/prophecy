import { createClipboard, writeClipboard } from './clipboard'
import Dropdown from './dropdown.svelte'
import {
  createFocusRestorer,
  getFocusable,
  lockBodyScroll,
  trapFocus,
} from './focus-trap'
import FooterShell from './footer-shell.svelte'
import GithubIcon from './github-icon.svelte'
import KbdChip from './kbd-chip.svelte'
import { computeScrollFade, scrollFade } from './scroll-fade'
import SearchTrigger from './search-trigger.svelte'
import { escapeJsonLd, jsonLdScriptTag } from './seo-head'
import SeoHead from './seo-head.svelte'
import TopbarShell from './topbar-shell.svelte'

export type {
  ClipboardController,
  ClipboardHost,
  ClipboardOptions,
} from './clipboard'
export type {
  FocusableElement,
  FocusBodyElement,
  FocusContainer,
  FocusKeyEvent,
  FocusRestorer,
  FocusStyleLike,
  FocusTrapHost,
} from './focus-trap'
export type {
  ScrollFadeElement,
  ScrollFadeHost,
  ScrollFadeOptions,
  ScrollFadeState,
} from './scroll-fade'
export type {
  SeoAlternate,
  SeoArticle,
  SeoHeadProps,
  SeoIcon,
  SeoOpenGraph,
  SeoTwitter,
} from './seo-head'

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
  computeScrollFade,
  createClipboard,
  createFocusRestorer,
  Dropdown,
  escapeJsonLd,
  FooterShell,
  getFocusable,
  GithubIcon,
  jsonLdScriptTag,
  KbdChip,
  lockBodyScroll,
  scrollFade,
  SearchTrigger,
  SeoHead,
  TopbarShell,
  trapFocus,
  writeClipboard,
}

<!--
  @component
  Mobile floating control bar (`< 40rem`) that replaces the top header and
  inline TOC on phones. Houses brand/home, expandable site & docs navigation,
  expandable live TOC, search, theme toggle, and scroll-to-top — collapsing
  smoothly to a right-edge floating action button while scrolling.
-->
<script lang="ts">
  import { page } from '$app/state'
  import ArrowUp from '@lucide/svelte/icons/arrow-up'
  import Compass from '@lucide/svelte/icons/compass'
  import ExternalLink from '@lucide/svelte/icons/external-link'
  import House from '@lucide/svelte/icons/house'
  import List from '@lucide/svelte/icons/list'
  import Moon from '@lucide/svelte/icons/moon'
  import Search from '@lucide/svelte/icons/search'
  import Sun from '@lucide/svelte/icons/sun'
  import X from '@lucide/svelte/icons/x'
  import { onMount } from 'svelte'
  import { prefersReducedMotion } from 'svelte/motion'

  import type { SiteLogo } from '../../spec/schema'
  import type { TocItem } from '../markdown'
  import type {
    DocsCollectionTab,
    DocsNavNode,
    DocsPageMeta,
    DocsVersionLink,
    NavSection,
  } from '../nav'
  import { docsStrings } from '../strings'
  import ForgeIcon from './forge-icon.svelte'
  import {
    applyThemeChoice,
    escapeCssUrl,
    isExternalHref,
    readCurrentTheme,
    repoLabel,
    resolveLogoSources,
    THEME_STORAGE_KEY,
  } from './helpers'
  import type {
    DocsLocaleLink,
    DocsRepoConfig,
    DocsSocialLink,
    DocsThemeConfig,
    ResolvedTheme,
  } from './helpers'
  import LocaleSwitcher from './locale-switcher.svelte'
  import MobileRail from './mobile-rail.svelte'
  import MobileTocPanel from './mobile-toc-panel.svelte'
  import { observeScrollActivity, scrollToTop } from './scroll-activity'
  import SidebarTree from './sidebar-tree.svelte'
  import VersionSwitcher from './version-switcher.svelte'

  export interface Props {
    readonly homeHref: string
    readonly locale: string
    readonly siteTitle: string
    readonly siteLogo?: SiteLogo
    readonly theme?: DocsThemeConfig
    readonly repo?: DocsRepoConfig
    readonly social?: readonly DocsSocialLink[]
    readonly nav: readonly NavSection[]
    readonly versions: readonly DocsVersionLink[]
    readonly languages?: readonly DocsLocaleLink[]
    readonly searchEnabled?: boolean
    readonly docsMeta?: Partial<DocsPageMeta>
    readonly docsRoots?: readonly DocsNavNode[]
    readonly docsCollections?: readonly DocsCollectionTab[]
    readonly docsTree?: readonly DocsNavNode[]
    readonly docsGrouped?: boolean
    readonly currentSlug?: string
    readonly toc?: readonly TocItem[]
    readonly onOpenSearch?: () => void
  }

  let {
    homeHref,
    locale,
    siteTitle,
    siteLogo,
    theme = { scheme: 'auto' },
    repo,
    social = [],
    nav,
    versions,
    languages = [],
    searchEnabled = true,
    docsMeta,
    docsRoots = [],
    docsCollections = [],
    docsTree = [],
    docsGrouped = false,
    currentSlug = '',
    toc = [],
    onOpenSearch,
  }: Props = $props()

  const SCROLL_SETTLE_MS = 1050
  const RETURN_THRESHOLD_PX = 80

  let ready = $state(false)
  let scrolling = $state(false)
  let currentScrollY = $state(0)
  let expanded = $state(false)
  let activePanel = $state<'navigation' | 'toc'>('navigation')
  let currentTheme = $state<ResolvedTheme>('light')
  let lastPath = ''

  const hasToc = $derived(toc.length > 0)
  const hasThemeToggle = $derived(theme.scheme === 'auto')
  const compactControl = $derived(
    currentScrollY > RETURN_THRESHOLD_PX ? 'return' : 'navigation',
  )
  const railCollapsed = $derived(scrolling)
  const navOpen = $derived(expanded && activePanel === 'navigation')
  const tocOpen = $derived(expanded && activePanel === 'toc' && hasToc)

  const cellCount = $derived(
    3 +
      (hasToc ? 1 : 0) +
      (searchEnabled ? 1 : 0) +
      (hasThemeToggle ? 1 : 0),
  )

  const customLogo = $derived(siteLogo === false ? undefined : siteLogo)
  const logoSources = $derived(resolveLogoSources(customLogo))

  const navLabel = $derived(
    navOpen ? docsStrings.nav.closeMenu() : docsStrings.nav.menu(),
  )
  const tocLabel = $derived(
    tocOpen ? docsStrings.toc.close() : docsStrings.toc.open(),
  )
  const nextTheme = $derived<ResolvedTheme>(
    currentTheme === 'dark' ? 'light' : 'dark',
  )
  const themeLabel = $derived(
    `${docsStrings.theme.toggle()} (${
      nextTheme === 'dark'
        ? docsStrings.theme.dark()
        : docsStrings.theme.light()
    })`,
  )
  const repoAriaLabel = $derived(
    repo ? repoLabel(repo.url, docsStrings.footer.repository()) : '',
  )
  const repoText = $derived.by(() => {
    if (!repo) return ''
    try {
      return (
        new URL(repo.url).pathname.replace(/^\/+|\/+$/g, '') ||
        docsStrings.footer.repository()
      )
    } catch {
      return docsStrings.footer.repository()
    }
  })
  const hasMetaRow = $derived(
    versions.length > 0 ||
      languages.length > 1 ||
      Boolean(repo) ||
      social.length > 0,
  )

  const scrollObserver = observeScrollActivity({
    idleDelay: SCROLL_SETTLE_MS,
    onActivity(active) {
      scrolling = active
    },
    onScroll(y) {
      currentScrollY = y
    },
  })

  function normalize_path(path: string): string {
    return path.replace(/\/+$/, '') || '/'
  }

  function is_nav_active(href: string): boolean {
    if (isExternalHref(href)) return false
    const cur = normalize_path(page.url.pathname)
    const target = normalize_path(href)
    const home = normalize_path(homeHref)

    if (target === home) return cur === home
    return cur === target || cur.startsWith(`${target}/`)
  }

  function handle_home_click(event: MouseEvent): void {
    expanded = false
    if (normalize_path(page.url.pathname) !== normalize_path(homeHref)) {
      return
    }
    event.preventDefault()
    scrollToTop()
  }

  function toggle_panel_kind(
    kind: 'navigation' | 'toc',
    toggle: () => void,
  ): void {
    scrolling = false
    if (activePanel !== kind) {
      activePanel = kind
      if (!expanded) toggle()
      return
    }
    toggle()
  }

  function handle_search_click(): void {
    expanded = false
    onOpenSearch?.()
  }

  function apply_next_theme(): void {
    currentTheme = nextTheme
    applyThemeChoice(currentTheme)
  }

  function handle_theme_click(): void {
    const doc = document as Document & {
      startViewTransition?: (cb: () => void) => unknown
    }

    if (!doc.startViewTransition || prefersReducedMotion.current) {
      apply_next_theme()
      return
    }
    doc.startViewTransition(apply_next_theme)
  }

  $effect(() => {
    const next = page.url.pathname

    if (lastPath && next !== lastPath) expanded = false
    lastPath = next
  })

  $effect(() => {
    if (!hasToc && activePanel === 'toc') activePanel = 'navigation'
  })

  onMount(() => {
    currentTheme = readCurrentTheme()
    const media = window.matchMedia('(prefers-color-scheme: dark)')
    const on_media_change = (event: MediaQueryListEvent): void => {
      try {
        if (window.localStorage.getItem(THEME_STORAGE_KEY)) return
      } catch {
        // Proceed with media preference if storage is unavailable.
      }
      currentTheme = event.matches ? 'dark' : 'light'
      document.documentElement.dataset.theme = currentTheme
    }

    media.addEventListener('change', on_media_change)
    const frame = requestAnimationFrame(() => {
      ready = true
    })

    return () => {
      cancelAnimationFrame(frame)
      media.removeEventListener('change', on_media_change)
    }
  })
</script>

{#snippet rail_panel(close: () => void)}
  {#if activePanel === 'toc' && hasToc}
    <MobileTocPanel items={toc} active={tocOpen} onClose={close} />
  {:else}
    <nav class="p-mrail-nav" aria-label={docsStrings.nav.mobile()}>
      <div class="p-mrail-nav-head">
        <a
          href={homeHref}
          class="p-mrail-nav-brand"
          onclick={(event) => {
            handle_home_click(event)
            close()
          }}
        >
          {siteTitle}
        </a>
        <span class="p-mrail-kicker">{docsStrings.nav.mobile()}</span>
      </div>

      <div class="p-mrail-nav-scroll p-thin-scroll">
        {#if nav.length > 0}
          <ul class="p-mrail-nav-list">
            {#each nav as item (`${item.href}-${item.label}`)}
              {@const external = isExternalHref(item.href)}
              {@const active = is_nav_active(item.href)}
              <li>
                <a
                  href={item.href}
                  target={external ? '_blank' : undefined}
                  rel={external ? 'noopener noreferrer' : undefined}
                  class="p-mrail-nav-link"
                  class:is-active={active}
                  aria-current={active ? 'page' : undefined}
                  onclick={close}
                >
                  <span class="p-mrail-nav-marker" aria-hidden="true"
                  ></span>
                  <span class="p-mrail-nav-title">{item.label}</span>
                  {#if external}
                    <ExternalLink
                      size={12}
                      strokeWidth={2}
                      class="p-mrail-nav-ext"
                      aria-hidden="true"
                    />
                  {/if}
                </a>
              </li>
            {/each}
          </ul>
        {/if}

        {#if docsMeta}
          <div class="p-mrail-docs">
            {#if docsRoots.length > 0}
              <div class="p-mrail-docs-tree">
                <SidebarTree
                  nodes={docsRoots}
                  {currentSlug}
                  onNavigate={close}
                />
              </div>
            {/if}
            {#if docsGrouped && docsCollections.length > 0}
              <ul class="p-mrail-collections">
                {#each docsCollections as item (item.id)}
                  {@const items = item.active
                    ? docsTree
                    : docsMeta.outlines?.[item.id]}
                  <li>
                    <a
                      href={item.href}
                      class="p-mrail-group"
                      class:is-active={item.active}
                      aria-current={item.active ? 'true' : undefined}
                      onclick={close}
                    >
                      {item.title}
                    </a>
                    {#if items?.length}
                      <SidebarTree
                        nodes={items}
                        {currentSlug}
                        onNavigate={close}
                      />
                    {/if}
                  </li>
                {/each}
              </ul>
            {/if}
          </div>
        {/if}
      </div>

      {#if hasMetaRow}
        <div class="p-mrail-meta">
          {#if versions.length > 0}
            <VersionSwitcher {versions} placement="top" align="start" />
          {/if}
          {#if languages.length > 1}
            <LocaleSwitcher
              {locale}
              {languages}
              placement="top"
              align="start"
            />
          {/if}
          {#each social as item (`${item.href}-${item.label}`)}
            <a
              href={item.href}
              class="p-key p-key-icon"
              target="_blank"
              rel="noopener noreferrer"
              aria-label={item.label}
              title={item.label}
            >
              <ForgeIcon icon={item.icon} href={item.href} size={14} />
            </a>
          {/each}
          {#if repo}
            <a
              href={repo.url}
              class="p-key p-mrail-repo"
              target="_blank"
              rel="noopener noreferrer"
              aria-label={repoAriaLabel}
              title={repoAriaLabel}
            >
              <ForgeIcon href={repo.url} size={14} />
              <span>{repoText}</span>
            </a>
          {/if}
        </div>
      {/if}
    </nav>
  {/if}
{/snippet}

<div {@attach scrollObserver} class="p-mobile-controls">
  <MobileRail
    visible={ready}
    collapsed={railCollapsed}
    cells={cellCount}
    {compactControl}
    label={docsStrings.nav.mobile()}
    bind:expanded
    panel={rail_panel}
  >
    {#snippet children(toggle_panel, panel_id)}
      <div
        class="p-mrail-cell"
        data-rail-cell
        data-rail-control="home"
        data-rail-priority="secondary"
      >
        <a
          href={homeHref}
          class="p-mrail-brand"
          aria-label={`${siteTitle} — ${docsStrings.nav.home()}`}
          title={siteTitle}
          onclick={handle_home_click}
        >
          {#if customLogo && typeof customLogo === 'object' && 'svg' in customLogo}
            <span
              class="p-mrail-logo-mark"
              style:mask-image={`url("${escapeCssUrl(customLogo.svg)}")`}
              style:background-color={customLogo.tint === 'accent'
                ? 'var(--p-bar-accent)'
                : (customLogo.tint ?? 'currentColor')}
              aria-hidden="true"
            ></span>
          {:else if logoSources}
            <img
              src={logoSources.light}
              alt=""
              class="p-mrail-logo"
              class:paired={logoSources.dark}
            />
            {#if logoSources.dark}
              <img
                src={logoSources.dark}
                alt=""
                class="p-mrail-logo dark"
              />
            {/if}
          {:else}
            <span class="p-mrail-icon" aria-hidden="true">
              <House size={16} strokeWidth={1.9} />
            </span>
          {/if}
        </a>
      </div>

      <div
        class="p-mrail-cell"
        data-rail-cell
        data-rail-compact-control=""
        data-rail-control="navigation"
        data-rail-priority={compactControl === 'navigation'
          ? 'primary'
          : 'secondary'}
      >
        <button
          type="button"
          class="p-mrail-action"
          aria-controls={panel_id}
          aria-expanded={navOpen}
          aria-label={navLabel}
          title={navLabel}
          onclick={() => toggle_panel_kind('navigation', toggle_panel)}
        >
          <span class="p-mrail-icon" aria-hidden="true">
            {#if navOpen}
              <X size={16} strokeWidth={2} />
            {:else}
              <Compass size={16} strokeWidth={1.9} />
            {/if}
          </span>
        </button>
      </div>

      {#if hasToc}
        <div
          class="p-mrail-cell"
          data-rail-cell
          data-rail-control="toc"
          data-rail-priority="secondary"
        >
          <button
            type="button"
            class="p-mrail-action"
            aria-controls={panel_id}
            aria-expanded={tocOpen}
            aria-label={tocLabel}
            title={tocLabel}
            onclick={() => toggle_panel_kind('toc', toggle_panel)}
          >
            <span class="p-mrail-icon" aria-hidden="true">
              {#if tocOpen}
                <X size={16} strokeWidth={2} />
              {:else}
                <List size={16} strokeWidth={1.9} />
              {/if}
            </span>
          </button>
        </div>
      {/if}

      {#if searchEnabled}
        <div
          class="p-mrail-cell"
          data-rail-cell
          data-rail-control="search"
          data-rail-priority="secondary"
        >
          <button
            type="button"
            class="p-mrail-action"
            aria-label={docsStrings.search.button()}
            title={docsStrings.search.button()}
            onclick={handle_search_click}
          >
            <span class="p-mrail-icon" aria-hidden="true">
              <Search size={16} strokeWidth={1.9} />
            </span>
          </button>
        </div>
      {/if}

      {#if hasThemeToggle}
        <div
          class="p-mrail-cell"
          data-rail-cell
          data-rail-control="theme"
          data-rail-priority="secondary"
        >
          <button
            type="button"
            class="p-mrail-action p-mrail-theme"
            aria-label={themeLabel}
            title={themeLabel}
            aria-pressed={currentTheme === 'dark'}
            onclick={handle_theme_click}
          >
            <span class="p-mrail-theme-icon is-sun" aria-hidden="true">
              <Sun size={16} strokeWidth={1.9} />
            </span>
            <span class="p-mrail-theme-icon is-moon" aria-hidden="true">
              <Moon size={16} strokeWidth={1.9} />
            </span>
          </button>
        </div>
      {/if}

      <div
        class="p-mrail-cell"
        data-rail-cell
        data-rail-compact-control=""
        data-rail-control="return"
        data-rail-priority={compactControl === 'return'
          ? 'primary'
          : 'secondary'}
      >
        <button
          type="button"
          class="p-mrail-action"
          aria-label={docsStrings.nav.backToTop()}
          title={docsStrings.nav.backToTop()}
          onclick={() => scrollToTop()}
        >
          <span class="p-mrail-icon" aria-hidden="true">
            <ArrowUp size={16} strokeWidth={1.9} />
          </span>
        </button>
      </div>
    {/snippet}
  </MobileRail>
</div>

<style>
  .p-mobile-controls {
    display: contents;
  }

  .p-mrail-brand,
  .p-mrail-action {
    box-sizing: border-box;
    display: grid;
    width: 100%;
    height: 100%;
    min-width: 0;
    padding: 0;
    border: 0;
    background-color: transparent;
    color: inherit;
    text-decoration: none;
    cursor: pointer;
    place-items: center;
    -webkit-tap-highlight-color: transparent;
    transition:
      background-color 128ms cubic-bezier(0.16, 1, 0.3, 1),
      color 128ms cubic-bezier(0.16, 1, 0.3, 1);
  }

  .p-mrail-icon {
    display: inline-flex;
    align-items: center;
    justify-content: center;
    opacity: 0.72;
    transition: opacity 128ms cubic-bezier(0.16, 1, 0.3, 1);
  }

  .p-mrail-action[aria-expanded='true'] .p-mrail-icon {
    opacity: 1;
  }

  @media (hover: hover) {
    .p-mrail-action:hover,
    .p-mrail-action:active {
      color: var(--p-surface);
      background-color: var(--p-fg);
    }

    .p-mrail-action:hover .p-mrail-icon,
    .p-mrail-action:active .p-mrail-icon {
      opacity: 1;
    }

    .p-mrail-action:hover .p-mrail-theme-icon.is-sun,
    .p-mrail-action:hover .p-mrail-theme-icon.is-moon,
    .p-mrail-action:active .p-mrail-theme-icon.is-sun,
    .p-mrail-action:active .p-mrail-theme-icon.is-moon {
      --p-theme-visible-opacity: 1;
    }
  }

  .p-mrail-brand:focus-visible,
  .p-mrail-action:focus-visible {
    outline: 2px solid var(--p-focus-ring);
    outline-offset: -2px;
  }

  .p-mrail-logo-mark,
  .p-mrail-logo {
    display: block;
    height: 20px;
    width: auto;
    max-width: 24px;
    object-fit: contain;
  }

  .p-mrail-logo-mark {
    width: 20px;
    mask-position: center;
    mask-size: contain;
    mask-repeat: no-repeat;
  }

  .p-mrail-logo.dark,
  :global(:root[data-theme='dark']) .p-mrail-logo.paired {
    display: none;
  }

  :global(:root[data-theme='dark']) .p-mrail-logo.dark {
    display: block;
  }

  .p-mrail-theme-icon {
    --p-theme-visible-opacity: 0.72;
    grid-area: 1 / 1;
    display: inline-flex;
    align-items: center;
    justify-content: center;
    opacity: var(--p-theme-visible-opacity);
    transition:
      rotate var(--p-dur-slow) var(--p-ease),
      opacity 128ms cubic-bezier(0.16, 1, 0.3, 1);
  }

  .p-mrail-theme-icon.is-sun,
  :global(:root[data-theme='dark']) .p-mrail-theme-icon.is-moon {
    opacity: 0;
    rotate: -70deg;
  }

  :global(:root[data-theme='dark']) .p-mrail-theme-icon.is-sun {
    opacity: var(--p-theme-visible-opacity);
    rotate: 0deg;
  }

  @media (prefers-color-scheme: dark) {
    :global(:root:not([data-theme='light'])) .p-mrail-theme-icon.is-sun {
      opacity: var(--p-theme-visible-opacity);
      rotate: 0deg;
    }

    :global(:root:not([data-theme='light'])) .p-mrail-theme-icon.is-moon {
      opacity: 0;
    }
  }

  /* Expandable navigation panel inside the floating rail */
  .p-mrail-nav {
    --p-key-bg: var(--p-bg);
    --p-key-fg: var(--p-fg-muted);
    --p-key-ring: var(--p-border-strong);
    display: grid;
    min-width: 0;
    gap: 0.625rem;
  }

  .p-mrail-nav-head {
    display: flex;
    align-items: baseline;
    justify-content: space-between;
    gap: 0.75rem;
    min-width: 0;
  }

  .p-mrail-nav-brand {
    min-width: 0;
    overflow: hidden;
    text-overflow: ellipsis;
    white-space: nowrap;
    color: var(--p-fg);
    font-family: var(--p-font-display);
    font-size: 0.875rem;
    font-weight: 650;
    letter-spacing: -0.02em;
    text-decoration: none;
  }

  .p-mrail-kicker {
    flex: none;
    color: var(--p-fg-subtle);
    font-size: 0.625rem;
    font-weight: 600;
    letter-spacing: 0.08em;
    line-height: 1;
    text-transform: uppercase;
  }

  .p-mrail-nav-scroll {
    max-height: min(48svh, 20rem);
    overflow-y: auto;
    overscroll-behavior: contain;
    margin-inline: -0.25rem;
    padding-inline: 0.25rem;
  }

  .p-mrail-nav-list {
    display: grid;
    margin: 0;
    padding: 0;
    list-style: none;
  }

  .p-mrail-nav-list li {
    min-width: 0;
  }

  .p-mrail-nav-link {
    display: flex;
    min-width: 0;
    min-height: 2.125rem;
    padding-inline: 0.25rem;
    align-items: center;
    gap: 0.625rem;
    color: var(--p-fg-muted);
    font-size: 0.8125rem;
    font-weight: 500;
    line-height: 1.3;
    text-decoration: none;
    transition:
      color 128ms cubic-bezier(0.16, 1, 0.3, 1),
      background-color 128ms cubic-bezier(0.16, 1, 0.3, 1);
  }

  .p-mrail-nav-marker {
    flex: none;
    width: 0.375rem;
    height: 2px;
    background: var(--p-border-strong);
    transition: background-color 128ms cubic-bezier(0.16, 1, 0.3, 1);
  }

  .p-mrail-nav-title {
    min-width: 0;
    flex: 1;
    overflow: hidden;
    text-overflow: ellipsis;
    white-space: nowrap;
  }

  .p-mrail-nav-link :global(.p-mrail-nav-ext) {
    flex: none;
    opacity: 0.6;
  }

  .p-mrail-nav-link.is-active {
    color: var(--p-fg);
  }

  .p-mrail-nav-link.is-active .p-mrail-nav-marker {
    background: var(--p-fg);
  }

  .p-mrail-nav-link:is(:hover, :focus-visible) {
    color: var(--p-fg);
    background-color: color-mix(in oklab, var(--p-fg) 5%, transparent);
  }

  .p-mrail-nav-link:is(:hover, :focus-visible) .p-mrail-nav-marker {
    background: var(--p-fg);
  }

  .p-mrail-nav-link:focus-visible {
    outline: 2px solid var(--p-focus-ring);
    outline-offset: 0.125rem;
  }

  .p-mrail-docs {
    margin-top: 0.625rem;
    padding-top: 0.625rem;
    border-top: 1px solid var(--p-border);
  }

  .p-mrail-docs-tree {
    margin-bottom: 0.5rem;
  }

  .p-mrail-collections {
    display: flex;
    flex-direction: column;
    gap: 0.375rem;
    margin: 0;
    padding: 0;
    list-style: none;
  }

  .p-mrail-collections :global(li > .p-tree:not(.is-nested)) {
    margin-block: 0.2rem 0.5rem;
  }

  .p-mrail-group {
    display: block;
    padding: 0.3rem 0.25rem 0.1rem;
    color: var(--p-fg-subtle);
    font-size: 0.625rem;
    font-weight: 600;
    letter-spacing: 0.08em;
    text-transform: uppercase;
    text-decoration: none;
  }

  .p-mrail-group.is-active {
    color: var(--p-fg);
  }

  .p-mrail-meta {
    display: flex;
    flex-wrap: wrap;
    align-items: center;
    gap: 0.5rem;
    padding-top: 0.625rem;
    border-top: 1px solid var(--p-border);
  }

  .p-mrail-repo {
    display: inline-flex;
    align-items: center;
    gap: 0.375rem;
    padding-inline: 0.625rem;
    max-width: 100%;
    overflow: hidden;
    font-family: var(--p-font-mono);
    font-size: 0.75rem;
    font-weight: 500;
    text-decoration: none;
  }

  .p-mrail-repo span {
    overflow: hidden;
    text-overflow: ellipsis;
    white-space: nowrap;
  }

  @media (prefers-reduced-motion: reduce) {
    .p-mrail-brand,
    .p-mrail-action,
    .p-mrail-icon,
    .p-mrail-theme-icon,
    .p-mrail-nav-link,
    .p-mrail-nav-marker {
      transition-duration: 1ms;
    }
  }
</style>

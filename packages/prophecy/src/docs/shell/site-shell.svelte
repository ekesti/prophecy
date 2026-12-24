<!--
  @component
  The built-in site chrome: header, page, footer. It owns the mobile menu
  state the header and the docs sidebar share, and its page-wide styles
  apply only to documents it renders, never to a site with its own app.
-->
<script lang="ts">
  import { page } from '$app/state'
  import { tick } from 'svelte'
  import type { Snippet } from 'svelte'

  import type { ProphecySlots } from '../../plugin'
  import type { Icon, SiteLogo } from '../../spec/schema'
  import {
    createFocusRestorer,
    getFocusable,
    lockBodyScroll,
    trapFocus,
  } from '../../ui/focus-trap'
  import type { TocItem } from '../markdown'
  import type {
    DocsNavNode,
    DocsPageMeta,
    DocsVersionLink,
    NavSection,
  } from '../nav'
  import type { SearchIndex } from '../search-client'
  import { docsStrings } from '../strings'
  import ForgeIcon from './forge-icon.svelte'
  import {
    isExternalHref,
    repoLabel,
    resolveSlotComponent,
  } from './helpers'
  import type {
    DocsBannerConfig,
    DocsFooterConfig,
    DocsLocaleLink,
    DocsRepoConfig,
    DocsSocialLink,
    DocsThemeConfig,
  } from './helpers'
  import LocaleSwitcher from './locale-switcher.svelte'
  import MobileControls from './mobile-controls.svelte'
  import { reveal } from './motion'
  import NavRail from './nav-rail.svelte'
  import { MOBILE_RAIL_QUERY } from './scroll-activity'
  import SheetEdge from './sheet-edge.svelte'
  import { setDocsShellState } from './shell-state'
  import SidebarTree from './sidebar-tree.svelte'
  import SiteBanner from './site-banner.svelte'
  import SiteFooter from './site-footer.svelte'
  import VersionSwitcher from './version-switcher.svelte'

  export interface Props {
    readonly locale: string
    readonly homeHref: string
    readonly siteTitle: string
    readonly siteDescription?: string
    readonly siteLogo?: SiteLogo
    readonly siteSecondaryLogo?: Icon
    readonly theme?: DocsThemeConfig
    readonly repo?: DocsRepoConfig
    readonly social?: readonly DocsSocialLink[]
    readonly banner?: DocsBannerConfig
    readonly footer?: DocsFooterConfig
    readonly nav: readonly NavSection[]
    readonly versions: readonly DocsVersionLink[]
    readonly languages?: readonly DocsLocaleLink[]
    readonly slots?: ProphecySlots
    readonly loadSearchIndex?: (locale: string) => Promise<SearchIndex>
    readonly children: Snippet
  }

  let {
    children,
    footer,
    siteDescription,
    banner,
    languages: propLanguages,
    slots,
    ...chrome
  }: Props = $props()

  const focusRestorer = createFocusRestorer()

  let menuOpen = $state(false)
  let searchOpen = $state(false)
  let registeredToc = $state<readonly TocItem[] | undefined>(undefined)
  let lastPathname = ''
  let bannerEl = $state<HTMLDivElement | undefined>(undefined)
  let menuEl = $state<HTMLDivElement | undefined>(undefined)
  let bannerOffset = $state<number | undefined>(undefined)

  const BannerSlot = $derived(resolveSlotComponent(slots, 'banner'))
  const FooterBeforeSlot = $derived(
    resolveSlotComponent(slots, 'footerBefore'),
  )
  const FooterAfterSlot = $derived(
    resolveSlotComponent(slots, 'footerAfter'),
  )
  const bannerId = $derived(
    !BannerSlot && banner?.dismissible ? banner.id : undefined,
  )

  const pageDataToc = $derived.by((): readonly TocItem[] => {
    if (page.data.showToc === false) return []
    return Array.isArray(page.data.toc)
      ? (page.data.toc as readonly TocItem[])
      : []
  })
  const activeToc = $derived(registeredToc ?? pageDataToc)

  setDocsShellState({
    get menuOpen() {
      return menuOpen
    },
    get searchOpen() {
      return searchOpen
    },
    get toc() {
      return activeToc
    },
    setMenuOpen(open: boolean) {
      menuOpen = open
    },
    toggleMenu() {
      menuOpen = !menuOpen
    },
    closeMenu() {
      menuOpen = false
    },
    setSearchOpen(open: boolean) {
      searchOpen = open
    },
    openSearch() {
      menuOpen = false
      searchOpen = true
    },
    setToc(items: readonly TocItem[] | undefined) {
      registeredToc = items
    },
  })

  const languages = $derived(
    propLanguages ??
      (page.data.languages as readonly DocsLocaleLink[] | undefined) ??
      [],
  )
  const searchEnabled = $derived(
    (page.data.docsOptions as { readonly search?: boolean } | undefined)
      ?.search ?? true,
  )
  const docsMeta = $derived(
    page.data.docsMeta as Partial<DocsPageMeta> | undefined,
  )
  const docsPages = $derived(docsMeta?.pages ?? [])
  const docsCollections = $derived(docsMeta?.collections ?? [])
  const docsTree = $derived(docsMeta?.tree ?? [])
  const currentSlug = $derived(
    typeof page.data.slug === 'string' ? page.data.slug : '',
  )
  const docsHasTop = $derived(
    Boolean(docsMeta?.home) || docsPages.length > 0,
  )
  const docsGrouped = $derived(
    Boolean(docsMeta) &&
      (docsHasTop ||
        docsCollections.length > 1 ||
        !docsCollections[0]?.active),
  )
  const docsHasActiveCollection = $derived(
    docsGrouped && docsCollections.some((item) => item.active),
  )

  function resolve_docs_roots(): readonly DocsNavNode[] {
    if (!docsMeta) return []
    const top = docsMeta.home ? [docsMeta.home, ...docsPages] : docsPages

    if (top.length > 0) return top
    return docsHasActiveCollection ? [] : docsTree
  }

  const docsRoots = $derived(resolve_docs_roots())
  const repoAriaLabel = $derived(
    chrome.repo
      ? repoLabel(chrome.repo.url, docsStrings.footer.repository())
      : '',
  )
  const repoText = $derived.by(() => {
    if (!chrome.repo) return ''
    try {
      return (
        new URL(chrome.repo.url).pathname.replace(/^\/+|\/+$/g, '') ||
        docsStrings.footer.repository()
      )
    } catch {
      return docsStrings.footer.repository()
    }
  })

  function close_menu(): void {
    menuOpen = false
  }

  function normalize_nav_path(path: string): string {
    return path.replace(/\/+$/, '') || '/'
  }

  function is_nav_item_active(href: string): boolean {
    if (isExternalHref(href)) return false
    const cur = normalize_nav_path(page.url.pathname)
    const target = normalize_nav_path(href)
    const home = normalize_nav_path(chrome.homeHref)

    if (target === home) return cur === home
    return cur === target || cur.startsWith(`${target}/`)
  }

  function handle_window_keydown(event: KeyboardEvent): void {
    if (!menuOpen) return
    if (event.key === 'Escape') {
      event.preventDefault()
      close_menu()
      return
    }
    if (event.key === 'Tab' && menuEl) trapFocus(menuEl, event)
  }

  function focus_menu_start(): void {
    const target = menuEl ? getFocusable(menuEl)[0] : undefined

    if (target) target.focus()
    else menuEl?.focus()
  }

  $effect(() => {
    const el = bannerEl

    if (!el || typeof window === 'undefined') {
      bannerOffset = undefined
      return
    }
    let measured = el.getBoundingClientRect().height
    const sync_offset = (): void => {
      const next = Math.max(0, Math.round(measured - window.scrollY))

      if (bannerOffset !== next) bannerOffset = next
    }
    const sync_height = (): void => {
      measured = el.getBoundingClientRect().height
      sync_offset()
    }
    const observer = new ResizeObserver(sync_height)

    observer.observe(el)
    sync_height()
    window.addEventListener('scroll', sync_offset, { passive: true })
    return () => {
      observer.disconnect()
      window.removeEventListener('scroll', sync_offset)
    }
  })

  $effect(() => {
    if (typeof window === 'undefined' || !window.matchMedia) return
    const mobile = window.matchMedia(MOBILE_RAIL_QUERY)
    const sync = (): void => {
      if (mobile.matches) menuOpen = false
    }

    sync()
    mobile.addEventListener('change', sync)
    return () => mobile.removeEventListener('change', sync)
  })

  $effect(() => {
    const next = page.url.pathname

    if (lastPathname && next !== lastPathname) menuOpen = false
    lastPathname = next
  })

  $effect(() => {
    if (!menuOpen) return
    focusRestorer.capture()
    const releaseScroll = lockBodyScroll()

    void tick().then(focus_menu_start)
    return () => {
      releaseScroll()
      focusRestorer.restore()
    }
  })
</script>

<svelte:window onkeydown={handle_window_keydown} />

<div
  class="p-shell"
  style:--p-banner-offset={
    bannerOffset !== undefined ? `${bannerOffset}px` : undefined
  }
>
  <div class="p-shell-field" aria-hidden="true"></div>
  <div class="p-shell-rails" aria-hidden="true"></div>
  <a class="p-skip" href="#p-main-content">
    {docsStrings.nav.skipToContent()}
  </a>

  {#if BannerSlot || banner}
    <div class="p-shell-banner" bind:this={bannerEl}>
      {#if BannerSlot}
        <BannerSlot />
      {:else if banner}
        <SiteBanner {banner} />
      {/if}
    </div>
  {/if}

  <NavRail {...chrome} {bannerId} {slots} {searchEnabled} />

  <div class="p-shell-content">
    {@render children()}
  </div>
  <div class="p-shell-seam"><SheetEdge side="bottom" /></div>

  {#if FooterBeforeSlot}
    <div class="p-shell-slot">
      <FooterBeforeSlot />
    </div>
  {/if}

  <SiteFooter
    siteTitle={chrome.siteTitle}
    {siteDescription}
    homeHref={chrome.homeHref}
    locale={chrome.locale}
    {languages}
    {footer}
    repo={chrome.repo}
    social={chrome.social}
  />

  {#if FooterAfterSlot}
    <div class="p-shell-slot">
      <FooterAfterSlot />
    </div>
  {/if}

  <MobileControls
    homeHref={chrome.homeHref}
    locale={chrome.locale}
    siteTitle={chrome.siteTitle}
    siteLogo={chrome.siteLogo}
    theme={chrome.theme}
    repo={chrome.repo}
    social={chrome.social}
    nav={chrome.nav}
    versions={chrome.versions}
    {languages}
    {searchEnabled}
    {docsMeta}
    {docsRoots}
    {docsCollections}
    {docsTree}
    {docsGrouped}
    {currentSlug}
    toc={activeToc}
    onOpenSearch={() => {
      menuOpen = false
      searchOpen = true
    }}
  />

  {#if menuOpen}
    <div class="p-shell-menu-root">
      <div
        class="p-shell-menu-backdrop"
        transition:reveal={'scrim'}
        aria-hidden="true"
        onclick={close_menu}
      ></div>
      <div
        bind:this={menuEl}
        class="p-shell-menu"
        transition:reveal={'menu'}
        role="dialog"
        aria-modal="true"
        aria-label={docsStrings.nav.mobile()}
        tabindex="-1"
      >
        <nav
          class="p-shell-menu-scroll p-thin-scroll"
          aria-label={docsStrings.nav.mobile()}
        >
          {#if chrome.nav.length > 0}
            <ul class="p-shell-menu-nav">
              {#each chrome.nav as item (`${item.href}-${item.label}`)}
                {@const external = isExternalHref(item.href)}
                {@const active = is_nav_item_active(item.href)}
                <li>
                  <a
                    href={item.href}
                    target={external ? '_blank' : undefined}
                    rel={external ? 'noopener noreferrer' : undefined}
                    class="p-shell-menu-link"
                    class:is-active={active}
                    aria-current={active ? 'true' : undefined}
                    onclick={close_menu}
                  >
                    {item.label}
                  </a>
                </li>
              {/each}
            </ul>
          {/if}

          {#if docsMeta}
            <div class="p-shell-menu-docs">
              {#if docsRoots.length > 0}
                <div class="p-shell-menu-tree">
                  <SidebarTree
                    nodes={docsRoots}
                    {currentSlug}
                    onNavigate={close_menu}
                  />
                </div>
              {/if}
              {#if docsGrouped && docsCollections.length > 0}
                <ul class="p-shell-menu-collections">
                  {#each docsCollections as item (item.id)}
                    {@const items = item.active
                      ? docsTree
                      : docsMeta.outlines?.[item.id]}
                    <li>
                      <a
                        href={item.href}
                        class="p-shell-menu-group"
                        class:is-active={item.active}
                        aria-current={item.active ? 'true' : undefined}
                        onclick={close_menu}
                      >
                        {item.title}
                      </a>
                      {#if items?.length}
                        <SidebarTree
                          nodes={items}
                          {currentSlug}
                          onNavigate={close_menu}
                        />
                      {/if}
                    </li>
                  {/each}
                </ul>
              {/if}
            </div>
          {/if}

          {#if
            chrome.versions.length > 0 ||
            languages.length > 1 ||
            chrome.repo ||
            (chrome.social?.length ?? 0) > 0
          }
            <div class="p-shell-menu-meta">
              {#if chrome.versions.length > 0}
                <VersionSwitcher versions={chrome.versions} />
              {/if}
              {#if languages.length > 1}
                <LocaleSwitcher
                  locale={chrome.locale}
                  {languages}
                  placement="top"
                  align="start"
                />
              {/if}
              {#each
                chrome.social ?? [] as item (`${item.href}-${item.label}`)
              }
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
              {#if chrome.repo}
                <a
                  href={chrome.repo.url}
                  class="p-key p-shell-menu-repo"
                  target="_blank"
                  rel="noopener noreferrer"
                  aria-label={repoAriaLabel}
                  title={repoAriaLabel}
                >
                  <ForgeIcon href={chrome.repo.url} size={14} />
                  <span>{repoText}</span>
                </a>
              {/if}
            </div>
          {/if}
        </nav>
      </div>
    </div>
  {/if}
</div>

<style>
  :global(html:has(.p-shell)) {
    background: var(--p-field);
    color: var(--p-fg);
    font-family: var(--p-font-sans);
    scroll-behavior: smooth;
    -webkit-text-size-adjust: 100%;
    text-size-adjust: 100%;
    -webkit-font-smoothing: antialiased;
    text-rendering: optimizeLegibility;
  }

  @media (prefers-reduced-motion: reduce) {
    :global(html:has(.p-shell)) {
      scroll-behavior: auto;
    }
  }

  @media (pointer: fine) and (forced-colors: none) {
    :global(html:has(.p-shell)) {
      scrollbar-width: none;
    }

    :global(html:has(.p-shell)::-webkit-scrollbar) {
      display: none;
    }
  }

  :global(body:has(.p-shell)) {
    margin: 0;
  }

  .p-shell,
  .p-shell :global(*),
  .p-shell :global(*::before),
  .p-shell :global(*::after) {
    box-sizing: border-box;
  }

  .p-shell {
    isolation: isolate;
    display: flex;
    flex-direction: column;
    min-height: 100dvh;
    overflow-x: clip;
    color: var(--p-fg);
    transition: color var(--p-dur) var(--p-ease);
  }

  /* The frame: wide on a landing page, a reading width on a docs page,
     whose nav and contents float in panes on the field (`--p-room` keeps
     space for the left one where the screen is too narrow to centre the
     frame between both).

     Two copies of it. `--p-frame-w`/`-x` are where it ends up, and pages
     lay out there at once, so text never rewraps during the move.
     `--p-sheet-w`/`-x` ease to it: the sheet behind the page, its rails,
     the header, the panes and the footer. */
  .p-shell {
    --p-banner-offset: 0px;
    --p-top-offset: calc(var(--p-header-h) + var(--p-banner-offset, 0px));
    --p-frame: var(--p-frame-landing);
    --p-room: 0px;
    --p-room-end: 0px;
    --p-frame-w: min(
      var(--p-frame),
      100vw - var(--p-room) - var(--p-room-end)
    );
    --p-frame-x: max(var(--p-room), (100vw - var(--p-frame-w)) / 2);
    --p-frame-a: var(--p-frame);
    --p-room-a: var(--p-room);
    --p-room-end-a: var(--p-room-end);
    --p-sheet-w: min(
      var(--p-frame-a),
      100vw - var(--p-room-a) - var(--p-room-end-a)
    );
    --p-sheet-x: max(var(--p-room-a), (100vw - var(--p-sheet-w)) / 2);
  }

  .p-shell:has(:global(.p-site-banner)) {
    --p-banner-offset: var(--p-banner-h, 2.375rem);
  }

  :global(:root[data-banner-dismissed])
    .p-shell:has(:global(.p-site-banner)) {
    --p-banner-offset: 0px;
  }

  .p-shell-banner {
    flex: none;
  }

  .p-shell-slot {
    width: var(--p-sheet-w);
    margin-left: var(--p-sheet-x);
  }

  .p-shell:has(:global(.p-shell-body)) {
    --p-frame: var(--p-frame-docs);
  }

  @media (width >= 64rem) {
    .p-shell:has(:global(.p-shell-body)) {
      --p-room: calc(
        var(--p-pane-w) + var(--p-pane-gap) + var(--p-pane-edge)
      );
      --p-room-end: var(--p-pane-edge);
    }
  }

  @media (prefers-reduced-motion: no-preference) {
    .p-shell {
      transition:
        color var(--p-dur) var(--p-ease),
        --p-frame-a 520ms var(--p-settle),
        --p-room-a 520ms var(--p-settle),
        --p-room-end-a 520ms var(--p-settle);
    }
  }

  /* Beyond the frame: the field, grain under a fine hatch. */
  .p-shell-field {
    position: fixed;
    inset: 0;
    z-index: -1;
    background: var(--p-field);
    pointer-events: none;
  }

  .p-shell-field::before,
  .p-shell-field::after {
    content: '';
    position: absolute;
    inset: 0;
  }

  .p-shell-field::before {
    opacity: var(--p-grain-ground);
    background-image: var(--p-grain);
    background-size: var(--p-grain-ground-size);
  }

  .p-shell-field::after {
    background-image: repeating-linear-gradient(
      -55deg,
      transparent 0 7px,
      var(--p-field-hatch) 7px 8px
    );
  }

  /* The rails run the full height of the screen, over the header and the
     footer alike. */
  .p-shell-rails {
    position: fixed;
    inset-block: 0;
    left: var(--p-sheet-x);
    z-index: 55;
    width: var(--p-sheet-w);
    border-inline: 1px solid var(--p-rail);
    pointer-events: none;
  }

  .p-shell-content {
    position: relative;
    isolation: isolate;
    flex: 1 0 auto;
    width: var(--p-frame-w);
    min-width: 0;
    margin-left: var(--p-frame-x);
    padding-bottom: clamp(3rem, 6vw, 5rem);
  }

  /* The sheet under the page, and its grain: drawn at the eased frame. */
  .p-shell-content::before,
  .p-shell-content::after {
    content: '';
    position: absolute;
    inset-block: 0;
    left: calc(var(--p-sheet-x) - var(--p-frame-x));
    z-index: -1;
    width: var(--p-sheet-w);
    pointer-events: none;
  }

  .p-shell-content::before {
    background: var(--p-bg);
  }

  .p-shell-content::after {
    opacity: var(--p-grain-sheet);
    background-image: var(--p-grain);
    background-size: var(--p-grain-size);
  }

  /* A landing page is wider than the sheet it grows from: it shows only
     as far as the sheet has reached. */
  .p-shell-content:has(> :global(.p-landing)) {
    padding-bottom: 0;
    clip-path: inset(
      0
        max(
          0px,
          var(--p-frame-x) + var(--p-frame-w) - var(--p-sheet-x) -
            var(--p-sheet-w)
        )
        0 max(0px, var(--p-sheet-x) - var(--p-frame-x))
    );
  }

  .p-shell-seam {
    width: var(--p-sheet-w);
    margin-left: var(--p-sheet-x);
  }

  /* A new kind of page settles in as the sheet moves. Only the page's
     own column moves, never an ancestor of the fixed panes. */
  @media (prefers-reduced-motion: no-preference) {
    .p-shell-content
      :global(:is(.p-landing, .p-page, .p-shell-body > .p-main)) {
      animation: p-page-in 420ms var(--p-settle) both;
    }
  }

  @keyframes p-page-in {
    from {
      opacity: 0;
      translate: 0 0.5rem;
    }
  }

  /* A pane floating on the field beside the frame: the docs nav on the
     left, the page's contents on the right. Panes ride along with the
     sheet, and settle in when a docs page opens. */
  :global(.p-pane) {
    position: fixed;
    top: calc(var(--p-top-offset) + var(--p-pane-edge));
    z-index: 45;
    display: flex;
    flex-direction: column;
    width: var(--p-pane-w);
    max-height: calc(100dvh - var(--p-top-offset) - 2 * var(--p-pane-edge));
    isolation: isolate;
    overflow: hidden;
    border: 1px solid var(--p-rail);
    border-radius: 12px;
    background: var(--p-bg);
    box-shadow: var(--p-elevation);
  }

  :global(.p-pane)::before {
    content: '';
    position: absolute;
    inset: 0;
    z-index: -1;
    opacity: var(--p-grain-sheet);
    background-image: var(--p-grain);
    background-size: var(--p-grain-size);
    pointer-events: none;
  }

  @media (prefers-reduced-motion: no-preference) {
    :global(.p-pane) {
      transition:
        opacity 360ms var(--p-settle),
        translate 520ms var(--p-settle);
    }

    @starting-style {
      :global(.p-pane) {
        opacity: 0;
        translate: 0 10px;
      }
    }
  }

  :global(.p-pane.is-start) {
    left: calc(var(--p-sheet-x) - var(--p-pane-gap) - var(--p-pane-w));
  }

  :global(.p-pane.is-end) {
    left: calc(var(--p-sheet-x) + var(--p-sheet-w) + var(--p-pane-gap));
  }

  .p-shell :global(:focus-visible) {
    outline: 2px solid var(--p-focus-ring);
    outline-offset: 2px;
  }

  .p-skip {
    position: fixed;
    top: -100%;
    left: 1rem;
    z-index: 200;
    padding: 0.5rem 0.875rem;
    border: 1px solid var(--p-accent);
    border-radius: var(--p-radius-sm);
    background: var(--p-bg);
    color: var(--p-fg);
    font-size: var(--p-text-sm);
    font-weight: 600;
    text-decoration: none;
  }

  .p-skip:focus {
    top: 0.75rem;
  }

  /* Animated mobile dropdown menu anchored directly under the header. */
  .p-shell-menu-root {
    position: fixed;
    inset: var(--p-top-offset) 0 0;
    z-index: 60;
    display: none;
  }

  .p-shell-menu-backdrop {
    position: fixed;
    inset: var(--p-top-offset) 0 0;
    z-index: 0;
    border: 0;
    padding: 0;
    background: var(--p-scrim);
    backdrop-filter: blur(2px);
    cursor: default;
  }

  .p-shell-menu {
    --p-key-bg: var(--p-surface);
    --p-key-fg: var(--p-fg-muted);
    --p-key-ring: var(--p-border-strong);
    position: relative;
    z-index: 1;
    display: flex;
    flex-direction: column;
    width: var(--p-sheet-w);
    max-height: calc(100dvh - var(--p-top-offset) - 1rem);
    margin-left: var(--p-sheet-x);
    overflow: hidden;
    border-top: 1px solid var(--p-border);
    border-bottom: 1px solid var(--p-border-strong);
    border-radius: 0 0 12px 12px;
    box-shadow: var(--p-elevation);
    background-color: var(--p-bg);
    color: var(--p-fg);
    transform-origin: top center;
  }

  .p-shell-menu-scroll {
    flex: 1;
    min-height: 0;
    overflow-y: auto;
    overscroll-behavior: contain;
    padding: 0.75rem var(--p-gutter) 1.25rem;
  }

  .p-shell-menu-nav {
    display: flex;
    flex-direction: column;
    gap: 0.125rem;
    margin: 0;
    padding: 0;
    list-style: none;
  }

  .p-shell-menu-link {
    position: relative;
    display: flex;
    align-items: center;
    min-height: 2.5rem;
    padding: 0.4375rem 0.625rem;
    border-radius: 6px;
    color: var(--p-fg-muted);
    font-size: 0.9375rem;
    font-weight: 560;
    text-decoration: none;
    transition:
      color var(--p-dur) var(--p-ease),
      background-color var(--p-dur) var(--p-ease);
  }

  .p-shell-menu-link:is(:hover, :focus-visible) {
    color: var(--p-fg);
    background: var(--p-hover);
  }

  .p-shell-menu-link.is-active {
    color: var(--p-fg);
    background: var(--p-accent-soft);
  }

  .p-shell-menu-link.is-active::before {
    content: '';
    position: absolute;
    inset: 0.45rem auto 0.45rem 0;
    width: 2px;
    border-radius: 999px;
    background: var(--p-accent);
  }

  .p-shell-menu-docs {
    margin-top: 0.75rem;
    padding-top: 0.875rem;
    border-top: 1px solid var(--p-border);
  }

  .p-shell-menu-tree {
    margin-bottom: 0.625rem;
  }

  .p-shell-menu-collections {
    display: flex;
    flex-direction: column;
    gap: 0.5rem;
    margin: 0;
    padding: 0;
    list-style: none;
  }

  .p-shell-menu-collections :global(li > .p-tree:not(.is-nested)) {
    margin-block: 0.25rem 0.625rem;
  }

  .p-shell-menu-group {
    display: block;
    padding: 0.375rem 0.5rem 0.125rem;
    color: var(--p-fg-subtle);
    font-size: 0.6875rem;
    font-weight: 650;
    letter-spacing: 0.06em;
    text-transform: uppercase;
    text-decoration: none;
  }

  .p-shell-menu-group.is-active {
    color: var(--p-fg);
  }

  .p-shell-menu-meta {
    display: flex;
    flex-wrap: wrap;
    align-items: center;
    gap: 0.5rem;
    margin-top: 0.875rem;
    padding-top: 0.875rem;
    border-top: 1px solid var(--p-border);
  }

  .p-shell-menu-repo {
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

  .p-shell-menu-repo span {
    overflow: hidden;
    text-overflow: ellipsis;
    white-space: nowrap;
  }

  @media (40rem <= width < 64rem) {
    .p-shell-menu-root {
      display: block;
    }
  }
</style>

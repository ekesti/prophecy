<!--
  @component
  The built-in site chrome: header, page, footer. It owns the mobile menu
  state the header and the docs sidebar share, and its page-wide styles
  apply only to documents it renders, never to a site with its own app.
-->
<script lang="ts">
  import { page } from '$app/state'
  import X from '@lucide/svelte/icons/x'
  import type { Snippet } from 'svelte'

  import type { DocsVersionLink, NavSection } from '#src/docs/nav.ts'
  import type { SearchRecord } from '#src/docs/search-client.ts'
  import { docsStrings } from '#src/docs/strings.ts'
  import type { Icon, SiteLogo } from '#src/spec/schema.ts'
  import { GithubIcon } from '#src/ui/index.ts'

  import { isExternalHref, repoLabel } from './helpers.ts'
  import type {
    DocsFooterConfig,
    DocsLocaleLink,
    DocsRepoConfig,
    DocsThemeConfig,
  } from './helpers.ts'
  import LocaleSwitcher from './locale-switcher.svelte'
  import { reveal } from './motion.ts'
  import NavRail from './nav-rail.svelte'
  import SheetEdge from './sheet-edge.svelte'
  import { setDocsShellState } from './shell-state.ts'
  import SiteFooter from './site-footer.svelte'
  import VersionSwitcher from './version-switcher.svelte'

  interface Props {
    readonly locale: string
    readonly homeHref: string
    readonly siteTitle: string
    readonly siteDescription?: string
    readonly siteLogo?: SiteLogo
    readonly siteSecondaryLogo?: Icon
    readonly theme?: DocsThemeConfig
    readonly repo?: DocsRepoConfig
    readonly footer?: DocsFooterConfig
    readonly nav: readonly NavSection[]
    readonly versions: readonly DocsVersionLink[]
    readonly loadSearchIndex?: (
      locale: string,
    ) => Promise<readonly SearchRecord[]>
    readonly children: Snippet
  }

  let { children, footer, siteDescription, ...chrome }: Props = $props()

  let menuOpen = $state(false)
  let sidebarCount = $state(0)
  let drawerCloseBtn = $state<HTMLButtonElement | undefined>(undefined)

  const hasSidebar = $derived(sidebarCount > 0)

  setDocsShellState({
    get menuOpen() {
      return menuOpen
    },
    get hasSidebar() {
      return hasSidebar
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
    registerSidebar() {
      sidebarCount += 1
      return () => {
        sidebarCount = Math.max(0, sidebarCount - 1)
      }
    },
  })

  const languages = $derived(
    (page.data.languages as readonly DocsLocaleLink[] | undefined) ?? [],
  )
  const searchEnabled = $derived(
    (page.data.docsOptions as { readonly search?: boolean } | undefined)
      ?.search ?? true,
  )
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
  const showFallbackDrawer = $derived(menuOpen && !hasSidebar)

  function normalizeNavPath(path: string): string {
    return path.replace(/\/+$/, '') || '/'
  }

  function isNavItemActive(href: string): boolean {
    if (isExternalHref(href)) return false
    const cur = normalizeNavPath(page.url.pathname)
    const target = normalizeNavPath(href)
    const home = normalizeNavPath(chrome.homeHref)

    if (target === home) return cur === home
    return cur === target || cur.startsWith(`${target}/`)
  }

  function handleWindowKeydown(event: KeyboardEvent): void {
    if (showFallbackDrawer && event.key === 'Escape') {
      event.preventDefault()
      menuOpen = false
    }
  }

  $effect(() => {
    void page.url.pathname
    menuOpen = false
  })

  $effect(() => {
    if (!showFallbackDrawer || typeof document === 'undefined') return
    const previous = document.body.style.overflow

    document.body.style.overflow = 'hidden'
    drawerCloseBtn?.focus()
    return () => {
      document.body.style.overflow = previous
    }
  })
</script>

<svelte:window onkeydown={handleWindowKeydown} />

<div class="p-shell">
  <div class="p-shell-field" aria-hidden="true"></div>
  <div class="p-shell-rails" aria-hidden="true"></div>
  <a class="p-skip" href="#p-main-content">
    {docsStrings.nav.skipToContent()}
  </a>

  <NavRail {...chrome} {languages} {searchEnabled} />

  <div class="p-shell-content">
    {@render children()}
  </div>
  <div class="p-shell-seam"><SheetEdge side="bottom" /></div>

  <SiteFooter
    siteTitle={chrome.siteTitle}
    {siteDescription}
    homeHref={chrome.homeHref}
    {footer}
    repo={chrome.repo}
  />

  {#if showFallbackDrawer}
    <div class="p-shell-drawer-root">
      <button
        type="button"
        class="p-shell-drawer-backdrop"
        transition:reveal={'scrim'}
        aria-label={docsStrings.nav.closeMenu()}
        onclick={() => {
          menuOpen = false
        }}
      ></button>
      <div
        class="p-shell-drawer"
        transition:reveal={'drawer'}
        role="dialog"
        aria-modal="true"
        aria-label={docsStrings.nav.collections()}
      >
        <header class="p-shell-drawer-head">
          <a
            href={chrome.homeHref}
            class="p-kicker p-shell-drawer-brand"
            onclick={() => {
              menuOpen = false
            }}
          >
            {chrome.siteTitle}
          </a>
          <button
            bind:this={drawerCloseBtn}
            type="button"
            class="p-key p-key-icon"
            aria-label={docsStrings.nav.closeMenu()}
            onclick={() => {
              menuOpen = false
            }}
          >
            <X size={16} strokeWidth={2} aria-hidden="true" />
          </button>
        </header>

        <nav
          class="p-shell-drawer-scroll p-thin-scroll"
          aria-label={docsStrings.nav.collections()}
        >
          {#if chrome.nav.length > 0}
            <ul class="p-shell-drawer-nav">
              {#each chrome.nav as item (`${item.href}-${item.label}`)}
                {@const external = isExternalHref(item.href)}
                {@const active = isNavItemActive(item.href)}
                <li>
                  <a
                    href={item.href}
                    target={external ? '_blank' : undefined}
                    rel={external ? 'noopener noreferrer' : undefined}
                    class="p-shell-drawer-link"
                    class:is-active={active}
                    aria-current={active ? 'true' : undefined}
                    onclick={() => {
                      menuOpen = false
                    }}
                  >
                    {item.label}
                  </a>
                </li>
              {/each}
            </ul>
          {/if}

          {#if chrome.versions.length > 0 || languages.length > 1 || chrome.repo}
            <div class="p-shell-drawer-meta">
              {#if chrome.versions.length > 0}
                <VersionSwitcher versions={chrome.versions} />
              {/if}
              {#if languages.length > 1}
                <LocaleSwitcher locale={chrome.locale} {languages} />
              {/if}
              {#if chrome.repo}
                <a
                  href={chrome.repo.url}
                  class="p-key p-shell-drawer-repo"
                  target="_blank"
                  rel="noopener noreferrer"
                  aria-label={repoAriaLabel}
                  title={repoAriaLabel}
                >
                  <GithubIcon size={14} />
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
    -webkit-font-smoothing: antialiased;
    text-rendering: optimizeLegibility;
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
    .p-shell-content :global(:is(.p-landing, .p-shell-body > .p-main)) {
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
    top: calc(var(--p-header-h) + var(--p-pane-edge));
    z-index: 45;
    display: flex;
    flex-direction: column;
    width: var(--p-pane-w);
    max-height: calc(100dvh - var(--p-header-h) - 2 * var(--p-pane-edge));
    isolation: isolate;
    overflow: hidden;
    border: 1px solid var(--p-rail);
    border-radius: 12px;
    background: var(--p-bg);
    box-shadow: var(--p-elevation);
    transition:
      opacity 360ms var(--p-settle),
      translate 520ms var(--p-settle);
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

  @starting-style {
    :global(.p-pane) {
      opacity: 0;
      translate: 0 10px;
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

  /* Animated mobile drawer for landing / non-sidebar pages. */
  .p-shell-drawer-root {
    position: fixed;
    inset: 0;
    z-index: 80;
    display: none;
  }

  .p-shell-drawer-backdrop {
    position: fixed;
    inset: 0;
    z-index: 0;
    border: 0;
    padding: 0;
    background: var(--p-scrim);
    cursor: default;
  }

  .p-shell-drawer {
    --p-key-bg: var(--p-surface);
    --p-key-fg: var(--p-fg-muted);
    --p-key-ring: var(--p-border-strong);
    position: fixed;
    inset: 0 auto 0 0;
    z-index: 1;
    display: flex;
    flex-direction: column;
    width: min(320px, 88vw);
    border-right: 1px solid var(--p-border-strong);
    box-shadow: var(--p-elevation);
    background-color: var(--p-bg);
    color: var(--p-fg);
  }

  .p-shell-drawer-head {
    display: flex;
    align-items: center;
    justify-content: space-between;
    gap: 0.75rem;
    height: var(--p-header-h);
    padding-inline: var(--p-gutter);
    border-bottom: 1px solid var(--p-border);
    flex: none;
  }

  .p-shell-drawer-brand {
    color: var(--p-fg);
    text-decoration: none;
    overflow: hidden;
    text-overflow: ellipsis;
    white-space: nowrap;
  }

  .p-shell-drawer-scroll {
    flex: 1;
    overflow-y: auto;
    overscroll-behavior: contain;
    padding: 1rem var(--p-gutter) 2rem;
  }

  .p-shell-drawer-nav {
    display: flex;
    flex-direction: column;
    gap: 0.125rem;
    margin: 0;
    padding: 0;
    list-style: none;
  }

  .p-shell-drawer-link {
    position: relative;
    display: flex;
    align-items: center;
    min-height: 2.75rem;
    padding: 0.5rem 0.75rem;
    border-radius: 6px;
    color: var(--p-fg-muted);
    font-size: 0.9375rem;
    font-weight: 550;
    text-decoration: none;
    transition:
      color var(--p-dur) var(--p-ease),
      background-color var(--p-dur) var(--p-ease);
  }

  .p-shell-drawer-link:is(:hover, :focus-visible) {
    color: var(--p-fg);
    background: var(--p-hover);
  }

  .p-shell-drawer-link.is-active {
    color: var(--p-fg);
    background: var(--p-accent-soft);
  }

  .p-shell-drawer-link.is-active::before {
    content: '';
    position: absolute;
    inset: 0.5rem auto 0.5rem 0;
    width: 2px;
    border-radius: 999px;
    background: var(--p-accent);
  }

  .p-shell-drawer-meta {
    display: flex;
    flex-wrap: wrap;
    align-items: center;
    gap: 0.5rem;
    margin-top: 1.25rem;
    padding-top: 1rem;
    border-top: 1px solid var(--p-border);
  }

  .p-shell-drawer-repo {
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

  .p-shell-drawer-repo span {
    overflow: hidden;
    text-overflow: ellipsis;
    white-space: nowrap;
  }

  @media (width < 1024px) {
    .p-shell-drawer-root {
      display: block;
    }
  }
</style>

<!--
  @component
  The built-in site chrome: header, page, footer. It owns the mobile menu
  state the header and the docs sidebar share, and its page-wide styles
  apply only to documents it renders, never to a site with its own app.
-->
<script lang="ts">
  import { page } from '$app/state'
  import type { Snippet } from 'svelte'

  import type { DocsVersionLink, NavSection } from '#src/docs/nav.ts'
  import type { SearchRecord } from '#src/docs/search-client.ts'
  import { docsStrings } from '#src/docs/strings.ts'
  import type { Icon, SiteLogo } from '#src/spec/schema.ts'

  import type {
    DocsFooterConfig,
    DocsLocaleLink,
    DocsRepoConfig,
    DocsThemeConfig,
  } from './helpers.ts'
  import NavRail from './nav-rail.svelte'
  import SheetEdge from './sheet-edge.svelte'
  import { setDocsShellState } from './shell-state.ts'
  import SiteFooter from './site-footer.svelte'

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

  setDocsShellState({
    get menuOpen() {
      return menuOpen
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
  })

  const languages = $derived(
    (page.data.languages as readonly DocsLocaleLink[] | undefined) ?? [],
  )
  const searchEnabled = $derived(
    (page.data.docsOptions as { readonly search?: boolean } | undefined)
      ?.search ?? true,
  )
</script>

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
</style>

<!--
  @component
  The site header: logo and title, the site's sections, search, version,
  theme and repository.
-->
<script lang="ts">
  import '#src/ui/chrome.css'
  import '#src/docs/styles/tokens.css'
  import { page } from '$app/state'
  import Check from '@lucide/svelte/icons/check'
  import ExternalLink from '@lucide/svelte/icons/external-link'
  import Menu from '@lucide/svelte/icons/menu'
  import X from '@lucide/svelte/icons/x'
  import type { Snippet } from 'svelte'

  import type { DocsVersionLink, NavSection } from '#src/docs/nav'
  import type { SearchIndex } from '#src/docs/search-client'
  import { docsStrings } from '#src/docs/strings'
  import type { ProphecySlots } from '#src/plugin'
  import type { Icon, SiteLogo } from '#src/spec/schema'
  import { Dropdown, SearchTrigger, TopbarShell } from '#src/ui'

  import DocsSearch from './docs-search.svelte'
  import ForgeIcon from './forge-icon.svelte'
  import {
    buildHeaderNavLayout,
    buildThemeInitHead,
    escapeCssUrl,
    isExternalHref,
    repoLabel,
    resolveHeaderNavMoreActive,
    resolveLogoSources,
    resolveSlotComponent,
  } from './helpers'
  import type {
    DocsRepoConfig,
    DocsSocialLink,
    DocsThemeConfig,
  } from './helpers'
  import { getDocsShellState } from './shell-state'
  import ThemeToggle from './theme-toggle.svelte'
  import VersionSwitcher from './version-switcher.svelte'

  export interface Props {
    readonly siteTitle: string
    readonly siteLogo?: SiteLogo
    readonly siteSecondaryLogo?: Icon
    readonly secondaryLogo?: Snippet
    readonly homeHref?: string
    readonly locale: string
    readonly nav: readonly NavSection[]
    readonly versions?: readonly DocsVersionLink[]
    readonly theme?: DocsThemeConfig
    readonly bannerId?: string
    readonly repo?: DocsRepoConfig
    readonly social?: readonly DocsSocialLink[]
    readonly slots?: ProphecySlots
    readonly searchEnabled?: boolean
    readonly loadSearchIndex?: (locale: string) => Promise<SearchIndex>
  }

  let {
    siteTitle,
    siteLogo,
    siteSecondaryLogo,
    secondaryLogo,
    homeHref = '/',
    locale,
    nav,
    versions = [],
    theme = { scheme: 'auto' },
    bannerId,
    repo,
    social = [],
    slots,
    searchEnabled = true,
    loadSearchIndex,
  }: Props = $props()

  const shell = getDocsShellState()
  let localSearchOpen = $state(false)
  let scrollY = $state(0)

  const searchOpen = $derived(shell ? shell.searchOpen : localSearchOpen)

  function set_search_open(open: boolean): void {
    if (shell) {
      shell.setSearchOpen(open)
      return
    }
    localSearchOpen = open
  }

  function normalize_path(path: string): string {
    const clean = path.replace(/\/+$/, '')

    return clean || '/'
  }

  function matches_prefix(pathname: string, href: string): boolean {
    const cur = normalize_path(pathname)
    const target = normalize_path(href)

    if (target === '/') return cur === '/'
    return cur === target || cur.startsWith(`${target}/`)
  }

  function resolve_active_href(
    links: readonly NavSection[],
    pathname: string,
    home: string,
  ): string | undefined {
    const internal = links.filter((link) => !isExternalHref(link.href))
    const homeNorm = normalize_path(home)
    const nonHome = internal
      .filter((link) => normalize_path(link.href) !== homeNorm)
      .filter((link) => matches_prefix(pathname, link.href))
      .toSorted((a, b) => b.href.length - a.href.length)

    if (nonHome.length > 0) return nonHome[0]?.href
    return internal.find((link) => normalize_path(link.href) === homeNorm)
      ?.href
  }

  const themeHeadHtml = $derived(buildThemeInitHead(theme, bannerId))
  const NavStartSlot = $derived(resolveSlotComponent(slots, 'navStart'))
  const NavEndSlot = $derived(resolveSlotComponent(slots, 'navEnd'))
  const repoName = $derived(
    repo ? repoLabel(repo.url, docsStrings.footer.repository()) : '',
  )
  const isErrorRoute = $derived(
    Boolean(page.error) ||
      page.url.pathname === '/404' ||
      page.url.pathname === '/404.html',
  )
  const activeHref = $derived(
    isErrorRoute
      ? undefined
      : resolve_active_href(nav, page.url.pathname, homeHref),
  )
  const navLayout = $derived(buildHeaderNavLayout(nav))
  const activeIndex = $derived(
    activeHref
      ? nav.findIndex(
          (item) => !isExternalHref(item.href) && item.href === activeHref,
        )
      : -1,
  )
  const moreActive = $derived(
    resolveHeaderNavMoreActive(navLayout.counts, nav.length, activeIndex),
  )
  const moreClass = $derived(
    navLayout.moreVisibility === 'always' ||
      navLayout.moreVisibility === 'none'
      ? 'p-nav-more'
      : `p-nav-more p-nav-more-from-${navLayout.moreVisibility}`,
  )
  const moreTriggerClass = $derived(
    [
      'p-topnav-link',
      'p-topnav-more',
      moreActive.wide ? 'is-active-wide' : '',
      moreActive.medium ? 'is-active-medium' : '',
      moreActive.compact ? 'is-active-compact' : '',
    ]
      .filter(Boolean)
      .join(' '),
  )
  const customPrimaryLogo = $derived(
    siteLogo === false ? undefined : siteLogo,
  )
  const logo = $derived(resolveLogoSources(customPrimaryLogo))
  const secondaryResolved = $derived(resolveLogoSources(siteSecondaryLogo))
  const hasPrimaryLogo = $derived(Boolean(customPrimaryLogo))
  const hasSecondaryLogo = $derived(
    Boolean(secondaryLogo || siteSecondaryLogo),
  )
  const menuOpen = $derived(shell?.menuOpen ?? false)
  const menuLabel = $derived(
    menuOpen ? docsStrings.nav.closeMenu() : docsStrings.nav.menu(),
  )
</script>

<svelte:head>
  <!-- eslint-disable-next-line svelte/no-at-html-tags -->
  {@html themeHeadHtml}
</svelte:head>

{#snippet render_logo_mark(
  spec: Icon,
  resolved: { readonly light: string; readonly dark?: string } | undefined,
)}
  {#if typeof spec === 'object' && 'svg' in spec}
    <span
      class="p-brand-mark"
      style:mask-image={`url("${escapeCssUrl(spec.svg)}")`}
      style:background-color={spec.tint === 'accent'
        ? 'var(--p-bar-accent)'
        : spec.tint}
      aria-hidden="true"
    ></span>
  {:else if resolved}
    <img
      src={resolved.light}
      alt=""
      class="p-brand-logo"
      class:paired={resolved.dark}
    />
    {#if resolved.dark}
      <img src={resolved.dark} alt="" class="p-brand-logo dark" />
    {/if}
  {/if}
{/snippet}

{#snippet header_brand()}
  {#if shell}
    <button
      type="button"
      class="p-key p-key-icon p-menu-toggle"
      aria-label={menuLabel}
      aria-expanded={menuOpen}
      onclick={() => shell.toggleMenu()}
    >
      {#if menuOpen}
        <X size={16} strokeWidth={2} aria-hidden="true" />
      {:else}
        <Menu size={16} strokeWidth={2} aria-hidden="true" />
      {/if}
    </button>
  {/if}

  <a href={homeHref} class="p-brand">
    {#if customPrimaryLogo}
      {@render render_logo_mark(customPrimaryLogo, logo)}
    {/if}
    {#if hasPrimaryLogo && hasSecondaryLogo}
      <span class="p-brand-sep" aria-hidden="true"></span>
    {/if}
    {#if secondaryLogo}
      <span class="p-brand-secondary">{@render secondaryLogo()}</span>
    {:else if siteSecondaryLogo}
      <span class="p-brand-secondary">
        {@render render_logo_mark(siteSecondaryLogo, secondaryResolved)}
      </span>
    {/if}
    <span class="p-brand-title">{siteTitle}</span>
  </a>

  {#if NavStartSlot}
    <NavStartSlot />
  {/if}
{/snippet}

{#snippet header_nav()}
  <nav class="p-topnav" aria-label={docsStrings.nav.primary()}>
    {#each navLayout.inline as entry (`${entry.item.href}-${entry.item.label}`)}
      {@const external = isExternalHref(entry.item.href)}
      {@const active = !external && entry.item.href === activeHref}
      <a
        href={entry.item.href}
        target={external ? '_blank' : undefined}
        rel={external ? 'noopener noreferrer' : undefined}
        class="p-topnav-link"
        class:is-active={active}
        class:p-nav-hide-medium={entry.hideBelow === 'medium'}
        class:p-nav-hide-compact={entry.hideBelow === 'compact'}
        aria-current={active ? 'true' : undefined}
      >
        {entry.item.label}
      </a>
    {/each}

    {#if navLayout.hasMore}
      <Dropdown
        label={docsStrings.nav.more()}
        menuLabel={docsStrings.nav.collections()}
        align="start"
        chevronSize={13}
        class={moreClass}
        triggerClass={moreTriggerClass}
        menuClass="p-nav-more-menu"
      >
        {#snippet trigger()}
          <span>{docsStrings.nav.more()}</span>
        {/snippet}

        {#snippet menu({ close })}
          {#each navLayout.overflow as entry (`${entry.item.href}-${entry.item.label}`)}
            {@const external = isExternalHref(entry.item.href)}
            {@const active = !external && entry.item.href === activeHref}
            <li
              role="none"
              class:p-nav-menu-medium-only={entry.showBelow === 'medium'}
              class:p-nav-menu-compact-only={entry.showBelow === 'compact'}
            >
              <a
                href={entry.item.href}
                target={external ? '_blank' : undefined}
                rel={external ? 'noopener noreferrer' : undefined}
                role="menuitem"
                class="p-nav-more-item"
                class:is-active={active}
                aria-current={active ? 'true' : undefined}
                onclick={close}
              >
                <span class="p-nav-more-label">{entry.item.label}</span>
                <span class="p-nav-more-icon" aria-hidden="true">
                  {#if active}
                    <Check size={13} strokeWidth={2.2} />
                  {:else if external}
                    <ExternalLink size={12} strokeWidth={2} />
                  {/if}
                </span>
              </a>
            </li>
          {/each}
        {/snippet}
      </Dropdown>
    {/if}
  </nav>
{/snippet}

{#snippet header_actions()}
  {#if searchEnabled}
    <SearchTrigger
      label={docsStrings.search.button()}
      shortcut={docsStrings.search.shortcut()}
      ariaLabel={docsStrings.search.button()}
      minWidth="168px"
      iconSize={14}
      onclick={() => {
        set_search_open(true)
      }}
      class="p-header-search"
    />
  {/if}

  {#if versions.length > 0}
    <VersionSwitcher {versions} class="p-header-version" />
  {/if}

  {#if theme.scheme === 'auto'}
    <ThemeToggle />
  {/if}

  {#each social as item (`${item.href}-${item.label}`)}
    <a
      href={item.href}
      class="p-key p-key-icon p-social-link"
      target="_blank"
      rel="noopener noreferrer"
      aria-label={item.label}
      title={item.label}
    >
      <ForgeIcon icon={item.icon} href={item.href} size={16} />
    </a>
  {/each}

  {#if repo}
    <a
      href={repo.url}
      class="p-key p-key-icon p-repo-link"
      target="_blank"
      rel="noopener noreferrer"
      aria-label={repoName}
      title={repoName}
    >
      <ForgeIcon href={repo.url} size={18} />
    </a>
  {/if}

  {#if NavEndSlot}
    <NavEndSlot />
  {/if}
{/snippet}

<svelte:window bind:scrollY />

<TopbarShell
  class={scrollY > 0 ? 'p-nav-rail is-scrolled' : 'p-nav-rail'}
  brand={header_brand}
  nav={nav.length > 0 ? header_nav : undefined}
  actions={header_actions}
/>

{#if searchEnabled}
  <DocsSearch
    bind:open={() => searchOpen, set_search_open}
    {locale}
    loadIndex={loadSearchIndex}
  />
{/if}

<style>
  /* The ink bar spans the frame only, its ends on the page's rails. */
  /* The header is the top of the sheet: the frame's width, in its
     colour, with a hairline under it once the page scrolls. */
  :global(.p-nav-rail) {
    position: sticky;
    top: 0;
    z-index: 50;
    flex: none;
    isolation: isolate;
    width: var(--p-sheet-w);
    height: var(--p-header-h);
    margin-left: var(--p-sheet-x);
    padding-inline: 0;
    container: p-bar / inline-size;
    background: var(--p-bar-bg);
    color: var(--p-bar-fg);
  }

  :global(.p-nav-rail)::before {
    content: '';
    position: absolute;
    inset: 0;
    z-index: -1;
    opacity: var(--p-grain-sheet);
    background-image: var(--p-grain);
    background-size: var(--p-grain-size);
    pointer-events: none;
  }

  :global(.p-nav-rail)::after {
    content: '';
    position: absolute;
    inset: auto 0 0;
    height: 1px;
    background: var(--p-bar-border);
    opacity: 0;
    pointer-events: none;
  }

  @media (prefers-reduced-motion: no-preference) {
    :global(.p-nav-rail)::after {
      transition: opacity 240ms ease;
    }
  }

  :global(.p-nav-rail.is-scrolled)::after {
    opacity: 1;
  }

  :global(.p-nav-rail .p-bar-slab) {
    height: 100%;
    width: 100%;
    gap: clamp(0.875rem, 2vw, 1.5rem);
    padding-inline: clamp(1.25rem, 3vw, 2.25rem);
    border: 0;
    border-radius: 0;
    background: none;
    box-shadow: none;
    color: var(--p-bar-fg);
  }

  :global(.p-nav-rail .p-topbar-brand) {
    gap: 0.625rem;
    min-width: 0;
    flex: 0 1 auto;
  }

  :global(.p-nav-rail .p-topbar-nav) {
    position: relative;
    flex: 1 1 0;
    height: 100%;
    min-width: 0;
    container: p-nav / inline-size;
  }

  :global(.p-nav-rail .p-topbar-actions) {
    flex: none;
    gap: 8px;
  }

  :global(.p-nav-rail .p-header-search) {
    font-size: 0.875rem;
  }

  :global(.p-nav-rail .p-header-search .p-search-kbd) {
    width: 22px;
    min-width: 22px;
    height: 22px;
    padding-inline: 0;
    font-size: 0.8125rem;
    font-weight: 500;
  }

  .p-brand {
    display: inline-flex;
    align-items: center;
    flex: 0 1 auto;
    gap: 0.625rem;
    min-width: 0;
    overflow: hidden;
    color: var(--p-bar-fg);
    text-decoration: none;
    transition: color var(--p-dur) var(--p-ease);
  }

  @layer prophecy.components {
    .p-brand-mark,
    .p-brand-logo {
      height: 24px;
      width: auto;
      max-width: 8rem;
      object-fit: contain;
      flex: none;
    }

    .p-brand-mark {
      aspect-ratio: 1;
      mask-position: center;
      mask-size: contain;
      mask-repeat: no-repeat;
      transition: background-color var(--p-dur) var(--p-ease);
    }
  }

  .p-brand-sep {
    display: inline-block;
    flex: none;
    width: 1px;
    height: 15px;
    background: color-mix(in oklab, var(--p-bar-fg) 22%, transparent);
  }

  .p-brand-secondary {
    display: inline-flex;
    align-items: center;
    flex: none;
  }

  .p-brand:hover {
    opacity: 0.75;
  }

  .p-brand-logo.dark,
  :global(:root[data-theme='dark']) .p-brand-logo.paired {
    display: none;
  }

  :global(:root[data-theme='dark']) .p-brand-logo.dark {
    display: block;
  }

  .p-brand-title {
    overflow: hidden;
    text-overflow: ellipsis;
    white-space: nowrap;
    font-family: var(--p-font-display);
    font-size: 1rem;
    font-weight: 650;
    letter-spacing: -0.02em;
  }

  .p-topnav {
    display: flex;
    align-items: center;
    gap: 0.25rem;
    height: 100%;
    min-width: 0;
  }

  :global(header.p-nav-rail .p-nav-more.p-nav-more-from-medium),
  :global(header.p-nav-rail .p-nav-more.p-nav-more-from-compact) {
    display: none;
  }

  .p-nav-menu-medium-only,
  .p-nav-menu-medium-only > .p-nav-more-item,
  .p-nav-menu-compact-only,
  .p-nav-menu-compact-only > .p-nav-more-item {
    display: none;
  }

  .p-topnav-link,
  :global(.p-nav-rail .p-topnav-more) {
    position: relative;
    display: inline-flex;
    align-items: center;
    flex: none;
    height: 2rem;
    padding-inline: 0.75rem;
    border: 0;
    border-radius: 6px;
    background: transparent;
    white-space: nowrap;
    color: var(--p-bar-muted);
    font-family: inherit;
    font-size: var(--p-text-sm);
    font-weight: 500;
    line-height: 1;
    text-decoration: none;
    transition:
      color var(--p-dur) var(--p-ease),
      background-color var(--p-dur) var(--p-ease);
  }

  :global(.p-nav-rail .p-topnav-more) {
    gap: 0.25rem;
  }

  .p-topnav-link:hover,
  .p-topnav-link:focus-visible,
  :global(.p-nav-rail .p-topnav-more:hover),
  :global(.p-nav-rail .p-topnav-more:focus-visible),
  :global(.p-nav-rail .p-topnav-more[aria-expanded='true']) {
    color: var(--p-bar-fg);
    background: var(--p-hover);
  }

  .p-topnav-link.is-active,
  :global(.p-nav-rail .p-topnav-more.is-active-wide) {
    color: var(--p-bar-fg);
  }

  .p-topnav-link.is-active::after,
  :global(.p-nav-rail .p-topnav-more.is-active-wide::after) {
    content: '';
    position: absolute;
    inset: auto 0.75rem calc((var(--p-header-h) - 2rem) / -2);
    height: 2px;
    background: var(--p-accent);
  }

  :global(.p-nav-more-menu) {
    width: max-content;
    min-width: max(100%, 10.5rem);
    max-width: min(20rem, calc(100vw - 1.5rem));
    padding: 0.25rem;
    font-family: var(--p-font-sans);
    background: var(--p-menu-bg);
    color: var(--p-menu-fg, var(--p-fg));
    border: 1px solid var(--p-menu-border);
    border-radius: var(--p-radius-sm);
    box-shadow: var(--p-menu-shadow);
    --p-focus-ring: var(--p-accent);
  }

  .p-nav-more-item {
    display: grid;
    grid-template-columns: minmax(0, 1fr) 1rem;
    align-items: center;
    gap: 0.75rem;
    padding: 0.45rem 0.625rem;
    border-radius: var(--p-radius-xs);
    color: var(--p-fg-muted);
    font-size: var(--p-text-sm);
    font-weight: 500;
    line-height: 1.35;
    text-decoration: none;
    white-space: nowrap;
    transition:
      background-color var(--p-dur) var(--p-ease),
      color var(--p-dur) var(--p-ease);
  }

  .p-nav-more-label {
    white-space: nowrap;
  }

  .p-nav-more-icon {
    display: inline-flex;
    align-items: center;
    justify-content: center;
    width: 1rem;
    height: 1rem;
  }

  .p-nav-more-item:hover,
  .p-nav-more-item:focus-visible {
    background: var(--p-hover);
    color: var(--p-fg);
  }

  .p-nav-more-item:focus-visible {
    outline: 2px solid var(--p-focus-ring);
    outline-offset: -2px;
  }

  .p-nav-more-item.is-active {
    background: var(--p-accent-soft);
    color: var(--p-accent-text, var(--p-accent));
    font-weight: 600;
  }

  .p-menu-toggle {
    display: none;
  }

  /* Pure-CSS progressive overflow measured against `.p-topbar-nav`'s own
     inline-size (`p-nav`) so SSR and hydration lay out identically with zero
     post-mount measurement while utilizing the actual space between the
     brand and actions. */
  @container p-nav (width < 26rem) {
    .p-nav-hide-medium {
      display: none;
    }

    :global(header.p-nav-rail .p-nav-more.p-nav-more-from-medium) {
      display: inline-flex;
    }

    .p-nav-menu-medium-only {
      display: list-item;
    }

    .p-nav-menu-medium-only > .p-nav-more-item {
      display: grid;
    }

    :global(.p-nav-rail .p-topnav-more.is-active-medium) {
      color: var(--p-bar-fg);
    }

    :global(.p-nav-rail .p-topnav-more.is-active-medium::after) {
      content: '';
      position: absolute;
      inset: auto 0.75rem calc((var(--p-header-h) - 2rem) / -2);
      height: 2px;
      background: var(--p-accent);
    }
  }

  @container p-nav (width < 18rem) {
    .p-nav-hide-compact {
      display: none;
    }

    :global(header.p-nav-rail .p-nav-more.p-nav-more-from-compact) {
      display: inline-flex;
    }

    .p-nav-menu-compact-only {
      display: list-item;
    }

    .p-nav-menu-compact-only > .p-nav-more-item {
      display: grid;
    }

    :global(.p-nav-rail .p-topnav-more.is-active-compact) {
      color: var(--p-bar-fg);
    }

    :global(.p-nav-rail .p-topnav-more.is-active-compact::after) {
      content: '';
      position: absolute;
      inset: auto 0.75rem calc((var(--p-header-h) - 2rem) / -2);
      height: 2px;
      background: var(--p-accent);
    }
  }

  @container p-bar (width < 48rem) {
    :global(header.p-nav-rail .p-header-search.p-key-field) {
      min-width: 0;
      width: var(--p-key-h);
      height: var(--p-key-h);
      justify-content: center;
      gap: 0;
      padding: 0;
    }

    :global(header.p-nav-rail .p-header-search .p-search-label),
    :global(header.p-nav-rail .p-header-search .p-search-kbd) {
      display: none;
    }
  }

  @media (width < 1024px) {
    :global(.p-nav-rail .p-bar-slab) {
      padding-inline: var(--p-gutter);
    }

    .p-menu-toggle {
      display: inline-flex;
    }

    :global(.p-nav-rail .p-topbar-nav) {
      display: none;
    }
  }

  @media (width < 640px) {
    .p-brand-mark,
    .p-brand-logo {
      height: 17px;
    }

    .p-brand-title {
      font-size: 1rem;
    }

    :global(.p-nav-rail .p-bar-slab) {
      gap: 0.5rem;
    }

    :global(.p-nav-rail .p-topbar-brand) {
      gap: 0.5rem;
    }

    :global(.p-nav-rail .p-topbar-actions) {
      gap: 6px;
    }

    :global(header.p-nav-rail .p-topbar-actions .p-header-version),
    :global(header.p-nav-rail .p-topbar-actions .p-social-link),
    :global(header.p-nav-rail .p-topbar-actions .p-repo-link) {
      display: none;
    }
  }

  @media (width < 400px) {
    .p-brand {
      gap: 0.375rem;
    }

    .p-brand-sep,
    .p-brand-sep + .p-brand-secondary {
      display: none;
    }
  }

  @media (width < 370px) {
    .p-brand-title {
      font-size: 0.9375rem;
    }
  }

  @media (width < 350px) {
    .p-brand-mark,
    .p-brand-logo {
      height: 1.0625rem;
      max-width: 1.75rem;
    }
  }
</style>

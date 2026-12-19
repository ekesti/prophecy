<!--
  @component
  The site header: logo and title, the site's sections, search, version,
  language, theme and repository.
-->
<script lang="ts">
  import '#src/ui/chrome.css'
  import '#src/docs/styles/tokens.css'
  import { page } from '$app/state'
  import Menu from '@lucide/svelte/icons/menu'
  import X from '@lucide/svelte/icons/x'
  import type { Snippet } from 'svelte'

  import { EKESTI_MARK, EKESTI_MARK_SIZE } from '#src/brand.ts'
  import type { DocsVersionLink, NavSection } from '#src/docs/nav.ts'
  import type { SearchRecord } from '#src/docs/search-client.ts'
  import { docsStrings } from '#src/docs/strings.ts'
  import type { Icon, SiteLogo } from '#src/spec/schema.ts'
  import { GithubIcon, SearchTrigger, TopbarShell } from '#src/ui/index.ts'

  import DocsSearch from './docs-search.svelte'
  import {
    buildThemeInitHead,
    isExternalHref,
    repoLabel,
    resolveLogoSources,
  } from './helpers.ts'
  import type {
    DocsLocaleLink,
    DocsRepoConfig,
    DocsThemeConfig,
  } from './helpers.ts'
  import LocaleSwitcher from './locale-switcher.svelte'
  import { getDocsShellState } from './shell-state.ts'
  import ThemeToggle from './theme-toggle.svelte'
  import VersionSwitcher from './version-switcher.svelte'

  interface Props {
    readonly siteTitle: string
    readonly siteLogo?: SiteLogo
    readonly siteSecondaryLogo?: Icon
    readonly secondaryLogo?: Snippet
    readonly homeHref?: string
    readonly locale: string
    readonly nav: readonly NavSection[]
    readonly versions?: readonly DocsVersionLink[]
    readonly languages?: readonly DocsLocaleLink[]
    readonly theme?: DocsThemeConfig
    readonly repo?: DocsRepoConfig
    readonly searchEnabled?: boolean
    readonly loadSearchIndex?: (
      locale: string,
    ) => Promise<readonly SearchRecord[]>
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
    languages = [],
    theme = { scheme: 'auto' },
    repo,
    searchEnabled = true,
    loadSearchIndex,
  }: Props = $props()

  const shell = getDocsShellState()
  let searchOpen = $state(false)
  let scrollY = $state(0)

  function normalizePath(path: string): string {
    const clean = path.replace(/\/+$/, '')

    return clean || '/'
  }

  function matchesPrefix(pathname: string, href: string): boolean {
    const cur = normalizePath(pathname)
    const target = normalizePath(href)

    if (target === '/') return cur === '/'
    return cur === target || cur.startsWith(`${target}/`)
  }

  function resolveActiveHref(
    links: readonly NavSection[],
    pathname: string,
    home: string,
  ): string | undefined {
    const internal = links.filter((link) => !isExternalHref(link.href))
    const homeNorm = normalizePath(home)
    const nonHome = internal
      .filter((link) => normalizePath(link.href) !== homeNorm)
      .filter((link) => matchesPrefix(pathname, link.href))
      .toSorted((a, b) => b.href.length - a.href.length)

    if (nonHome.length > 0) return nonHome[0]?.href
    return internal.find((link) => normalizePath(link.href) === homeNorm)
      ?.href
  }

  const themeHeadHtml = $derived(buildThemeInitHead(theme))
  const repoName = $derived(
    repo ? repoLabel(repo.url, docsStrings.footer.repository()) : '',
  )
  const activeHref = $derived(
    resolveActiveHref(nav, page.url.pathname, homeHref),
  )
  const customPrimaryLogo = $derived(
    siteLogo === false ? undefined : siteLogo,
  )
  const logo = $derived(resolveLogoSources(customPrimaryLogo))
  const secondaryResolved = $derived(resolveLogoSources(siteSecondaryLogo))
  const hasPrimaryLogo = $derived(siteLogo !== false)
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

{#snippet renderLogoMark(
  spec: Icon,
  resolved: { readonly light: string; readonly dark?: string } | undefined,
)}
  {#if typeof spec === 'object' && 'svg' in spec}
    <span
      class="p-brand-mark"
      style:mask-image={`url("${spec.svg}")`}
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

{#snippet headerBrand()}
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
      {@render renderLogoMark(customPrimaryLogo, logo)}
    {:else if siteLogo !== false}
      <svg
        class="p-brand-mark p-brand-default"
        viewBox="0 0 {EKESTI_MARK_SIZE.width} {EKESTI_MARK_SIZE.height}"
        fill="none"
        aria-hidden="true"
      >
        <path fill="currentColor" fill-rule="evenodd" d={EKESTI_MARK} />
      </svg>
    {/if}
    {#if hasPrimaryLogo && hasSecondaryLogo}
      <span class="p-brand-sep" aria-hidden="true"></span>
    {/if}
    {#if secondaryLogo}
      <span class="p-brand-secondary">{@render secondaryLogo()}</span>
    {:else if siteSecondaryLogo}
      <span class="p-brand-secondary">
        {@render renderLogoMark(siteSecondaryLogo, secondaryResolved)}
      </span>
    {/if}
    <span class="p-brand-title">{siteTitle}</span>
  </a>
{/snippet}

{#snippet headerNav()}
  <nav class="p-topnav" aria-label={docsStrings.nav.collections()}>
    {#each nav as item (`${item.href}-${item.label}`)}
      {@const external = isExternalHref(item.href)}
      {@const active = !external && item.href === activeHref}
      <a
        href={item.href}
        target={external ? '_blank' : undefined}
        rel={external ? 'noopener noreferrer' : undefined}
        class="p-topnav-link"
        class:is-active={active}
        aria-current={active ? 'true' : undefined}
      >
        {item.label}
      </a>
    {/each}
  </nav>
{/snippet}

{#snippet headerActions()}
  {#if searchEnabled}
    <SearchTrigger
      label={docsStrings.search.button()}
      shortcut={docsStrings.search.shortcut()}
      ariaLabel={docsStrings.search.button()}
      minWidth="168px"
      iconSize={14}
      onclick={() => {
        searchOpen = true
      }}
      class="p-header-search"
    />
  {/if}

  {#if versions.length > 0}
    <VersionSwitcher {versions} class="p-header-version" />
  {/if}

  {#if languages.length > 1}
    <LocaleSwitcher {locale} {languages} />
  {/if}

  {#if theme.scheme === 'auto'}
    <ThemeToggle />
  {/if}

  {#if repo}
    <a
      href={repo.url}
      class="p-key p-key-icon p-repo-link"
      target="_blank"
      rel="noopener noreferrer"
      aria-label={repoName}
      title={repoName}
    >
      <GithubIcon size={18} />
    </a>
  {/if}
{/snippet}

<svelte:window bind:scrollY />

<TopbarShell
  class={scrollY > 0 ? 'p-nav-rail is-scrolled' : 'p-nav-rail'}
  brand={headerBrand}
  nav={nav.length > 0 ? headerNav : undefined}
  actions={headerActions}
/>

{#if searchEnabled}
  <DocsSearch bind:open={searchOpen} {locale} loadIndex={loadSearchIndex} />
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
    padding-inline: clamp(1.25rem, 3vw, 2.25rem);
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
    transition: opacity 240ms ease;
    pointer-events: none;
  }

  :global(.p-nav-rail.is-scrolled)::after {
    opacity: 1;
  }

  :global(.p-nav-rail .p-bar-slab) {
    height: 100%;
    width: 100%;
    gap: clamp(0.875rem, 2vw, 1.5rem);
    padding-inline: 0;
    border: 0;
    border-radius: 0;
    background: none;
    box-shadow: none;
    color: var(--p-bar-fg);
  }

  :global(.p-nav-rail .p-topbar-brand) {
    gap: 0.625rem;
    min-width: 0;
    flex: none;
  }

  :global(.p-nav-rail .p-topbar-nav) {
    height: 100%;
    min-width: 0;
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

  .p-brand-mark,
  .p-brand-logo {
    height: 24px;
    max-width: 4.5rem;
    object-fit: contain;
    width: auto;
    flex: none;
  }

  .p-brand-mark {
    aspect-ratio: 1.55;
    mask-position: center;
    mask-size: contain;
    mask-repeat: no-repeat;
    transition: background-color var(--p-dur) var(--p-ease);
  }

  .p-brand-default {
    display: block;
    color: inherit;
    transition: color var(--p-dur) var(--p-ease);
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

  .p-topnav-link {
    position: relative;
    display: inline-flex;
    align-items: center;
    height: 2rem;
    padding-inline: 0.75rem;
    border-radius: 6px;
    white-space: nowrap;
    color: var(--p-bar-muted);
    font-size: var(--p-text-sm);
    font-weight: 500;
    text-decoration: none;
    transition:
      color var(--p-dur) var(--p-ease),
      background-color var(--p-dur) var(--p-ease);
  }

  .p-topnav-link:hover,
  .p-topnav-link:focus-visible {
    color: var(--p-bar-fg);
    background: var(--p-hover);
  }

  .p-topnav-link.is-active {
    color: var(--p-bar-fg);
  }

  .p-topnav-link.is-active::after {
    content: '';
    position: absolute;
    inset: auto 0.75rem calc((var(--p-header-h) - 2rem) / -2);
    height: 2px;
    background: var(--p-accent);
  }

  .p-menu-toggle {
    display: none;
  }

  /* On the narrow docs frame the header tightens: the links trim their
     padding while search keeps its label until the bar is truly tight. */
  @container p-bar (width < 60rem) {
    :global(.p-nav-rail .p-header-search) {
      min-width: 0;
    }

    .p-topnav-link {
      padding-inline: 0.5rem;
    }

    .p-topnav-link.is-active::after {
      inset-inline: 0.5rem;
    }
  }

  @container p-bar (width < 42rem) {
    :global(.p-nav-rail .p-header-search .p-search-label) {
      display: none;
    }
  }

  @media (width < 1024px) {
    :global(.p-nav-rail) {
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
      padding-inline: 0;
    }

    :global(.p-nav-rail .p-topbar-brand) {
      gap: 0.5rem;
    }

    :global(.p-nav-rail .p-topbar-actions) {
      gap: 6px;
    }

    :global(header.p-nav-rail .p-topbar-actions .p-header-version),
    :global(header.p-nav-rail .p-topbar-actions .p-repo-link) {
      display: none;
    }
  }

  @media (width < 460px) {
    :global(header.p-nav-rail .p-topbar-actions .p-dropdown-code) {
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
    :global(header.p-nav-rail .p-topbar-actions .p-dropdown-caret) {
      display: none;
    }

    :global(header.p-nav-rail .p-topbar-actions .p-locale-trigger) {
      width: var(--p-key-h);
      padding-inline: 0;
      justify-content: center;
    }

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

<!--
  @component
  Sticky Ekesti-derived docs masthead with brand mark, version pill,
  top-level nav, tactile `.p-key.p-field` search trigger with `/` chip,
  locale switcher, color scheme toggle, repo icon, and mobile drawer toggle.
-->
<script lang="ts">
  import Menu from '@lucide/svelte/icons/menu'
  import Search from '@lucide/svelte/icons/search'
  import X from '@lucide/svelte/icons/x'
  import type { Snippet } from 'svelte'

  import type { DocsNavLink, DocsVersionLink } from '#src/docs/nav.ts'
  import { docsStrings } from '#src/docs/strings.ts'
  import type { Icon, SiteLogo } from '#src/spec/schema.ts'

  import { isExternalHref, resolveLogoSources } from './helpers.ts'
  import type {
    DocsLocaleLink,
    DocsRepoConfig,
    DocsThemeConfig,
  } from './helpers.ts'
  import LocaleSwitcher from './locale-switcher.svelte'
  import ThemeToggle from './theme-toggle.svelte'
  import VersionSwitcher from './version-switcher.svelte'

  interface Props {
    readonly siteTitle: string
    readonly siteLogo?: SiteLogo
    readonly siteSecondaryLogo?: Icon
    readonly secondaryLogo?: Snippet
    readonly homeHref: string
    readonly locale: string
    readonly nav: readonly DocsNavLink[]
    readonly versions: readonly DocsVersionLink[]
    readonly languages: readonly DocsLocaleLink[]
    readonly theme: DocsThemeConfig
    readonly repo?: DocsRepoConfig
    readonly searchEnabled: boolean
    readonly menuOpen: boolean
    readonly onToggleMenu: () => void
    readonly onOpenSearch: () => void
  }

  let {
    siteTitle,
    siteLogo,
    siteSecondaryLogo,
    secondaryLogo,
    homeHref,
    locale,
    nav,
    versions,
    languages,
    theme,
    repo,
    searchEnabled,
    menuOpen,
    onToggleMenu,
    onOpenSearch,
  }: Props = $props()

  const customPrimaryLogo = $derived(
    siteLogo === false ? undefined : siteLogo,
  )
  const logo = $derived(resolveLogoSources(customPrimaryLogo))
  const secondaryResolved = $derived(resolveLogoSources(siteSecondaryLogo))
  const hasPrimaryLogo = $derived(siteLogo !== false)
  const hasSecondaryLogo = $derived(
    Boolean(secondaryLogo || siteSecondaryLogo),
  )
  const links = $derived(nav.filter((item) => item.href !== repo?.url))
  const menuLabel = $derived(
    menuOpen ? docsStrings.nav.closeMenu() : docsStrings.nav.menu(),
  )
</script>

{#snippet renderLogoMark(
  spec: Icon,
  resolved: { readonly light: string; readonly dark?: string } | undefined,
)}
  {#if typeof spec === 'object' && 'svg' in spec}
    <span
      class="p-brand-mark"
      style:mask-image={`url("${spec.svg}")`}
      style:background-color={spec.tint === 'accent'
        ? 'var(--p-accent)'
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

<header class="p-header">
  <div class="p-header-inner">
    <div class="p-header-start">
      <button
        type="button"
        class="p-key p-menu-toggle"
        aria-label={menuLabel}
        aria-expanded={menuOpen}
        onclick={onToggleMenu}
      >
        {#if menuOpen}
          <X size={16} strokeWidth={2} aria-hidden="true" />
        {:else}
          <Menu size={16} strokeWidth={2} aria-hidden="true" />
        {/if}
      </button>

      <a href={homeHref} class="p-brand">
        {#if customPrimaryLogo}
          {@render renderLogoMark(customPrimaryLogo, logo)}
        {:else if siteLogo !== false}
          <svg
            class="p-brand-mark p-brand-default"
            viewBox="0 0 248 160"
            aria-hidden="true"
          >
            <path
              fill="currentColor"
              fill-rule="evenodd"
              d="M22 0H238Q254 0 244 15L197 75Q193 80 197 85L244 145Q254 160 238 160H10Q0 160 0 150V26Q0 22 3 18L14 4Q17 0 22 0ZM26 12H118Q124 12 124 18V39Q124 45 118 45H53Q50 45 50 48V62Q50 65 53 65H114Q120 65 120 71V89Q120 95 114 95H53Q50 95 50 98V112Q50 115 53 115H118Q124 115 124 121V142Q124 148 118 148H18Q12 148 12 142V28Q12 25 15 22L21 14Q23 12 26 12Z"
            />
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

      {#if versions.length > 0}
        <VersionSwitcher {versions} class="p-header-version" />
      {/if}
    </div>

    {#if links.length > 0}
      <nav class="p-topnav" aria-label={docsStrings.nav.collections()}>
        {#each links as item (`${item.href}-${item.label}`)}
          {@const external = isExternalHref(item.href)}
          <a
            href={item.href}
            target={external ? '_blank' : undefined}
            rel={external ? 'noopener noreferrer' : undefined}
            class="p-topnav-link"
            class:is-active={item.active}
            aria-current={item.active ? 'true' : undefined}
          >
            {item.label}
          </a>
        {/each}
      </nav>
    {/if}

    <div class="p-header-end">
      {#if searchEnabled}
        <button
          type="button"
          class="p-key p-field p-search-trigger"
          aria-label={docsStrings.search.button()}
          onclick={onOpenSearch}
        >
          <span class="p-search-find">
            <Search size={14} strokeWidth={2} aria-hidden="true" />
            <span class="p-search-text">{docsStrings.search.button()}</span>
          </span>
          <kbd class="p-search-kbd">{docsStrings.search.shortcut()}</kbd>
        </button>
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
          class="p-key p-repo-link"
          target="_blank"
          rel="noopener noreferrer"
          aria-label={repo.url}
          title={repo.url}
        >
          <svg
            width="16"
            height="16"
            viewBox="0 0 16 16"
            aria-hidden="true"
          >
            <path
              fill="currentColor"
              d="M8 0C3.58 0 0 3.58 0 8c0 3.54 2.29 6.53 5.47 7.59.4.07.55-.17.55-.38 0-.19-.01-.82-.01-1.49-2.01.37-2.53-.49-2.69-.94-.09-.23-.48-.94-.82-1.13-.28-.15-.68-.52-.01-.53.63-.01 1.08.58 1.23.82.72 1.21 1.87.87 2.33.66.07-.52.28-.87.51-1.07-1.78-.2-3.64-.89-3.64-3.95 0-.87.31-1.59.82-2.15-.08-.2-.36-1.02.08-2.12 0 0 .67-.21 2.2.82a7.65 7.65 0 0 1 2-.27c.68 0 1.36.09 2 .27 1.53-1.04 2.2-.82 2.2-.82.44 1.1.16 1.92.08 2.12.51.56.82 1.27.82 2.15 0 3.07-1.87 3.75-3.65 3.95.29.25.54.73.54 1.48 0 1.07-.01 1.93-.01 2.2 0 .21.15.46.55.38A8.013 8.013 0 0 0 16 8c0-4.42-3.58-8-8-8Z"
            />
          </svg>
        </a>
      {/if}
    </div>
  </div>
</header>

<style>
  .p-header {
    position: sticky;
    top: 0;
    z-index: 40;
    height: var(--p-header-h);
    border-bottom: 1px solid var(--p-border);
    background: var(--p-bg);
    color: var(--p-fg);
  }

  .p-header-inner {
    display: flex;
    align-items: center;
    gap: clamp(1rem, 3vw, 3rem);
    height: 100%;
    max-width: 94rem;
    margin-inline: auto;
    padding-inline: var(--p-gutter);
  }

  .p-header-start {
    display: flex;
    align-items: center;
    gap: 0.75rem;
    min-width: 0;
    flex: 0 1 auto;
  }

  .p-brand {
    display: inline-flex;
    align-items: center;
    gap: 0.625rem;
    min-width: 0;
    color: var(--p-fg);
    text-decoration: none;
    transition: color var(--p-dur) var(--p-ease);
  }

  .p-brand-mark,
  .p-brand-logo {
    height: 21px;
    max-width: 5rem;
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
    background: var(--p-border-strong);
  }

  .p-brand-secondary {
    display: inline-flex;
    align-items: center;
    flex: none;
  }

  .p-brand:hover {
    color: var(--p-accent);
  }

  .p-brand-logo.dark,
  :global(:root[data-theme='dark']) .p-brand-logo.paired {
    display: none;
  }

  :global(:root[data-theme='dark']) .p-brand-logo.dark {
    display: block;
  }

  .p-brand-title {
    font-family: var(--p-font-display);
    font-size: 1.125rem;
    font-weight: 680;
    letter-spacing: -0.028em;
    white-space: nowrap;
    overflow: hidden;
    text-overflow: ellipsis;
  }

  .p-topnav {
    display: flex;
    align-items: center;
    gap: 1.5rem;
    height: 100%;
    overflow-x: auto;
    scrollbar-width: none;
  }

  .p-topnav-link {
    position: relative;
    display: inline-flex;
    align-items: center;
    height: 100%;
    padding: 0 0.125rem;
    color: var(--p-fg-muted);
    font-size: var(--p-text-sm);
    font-weight: 500;
    text-decoration: none;
    white-space: nowrap;
    transition: color var(--p-dur) var(--p-ease);
  }

  .p-topnav-link:hover,
  .p-topnav-link:focus-visible {
    color: var(--p-fg);
  }

  .p-topnav-link.is-active {
    color: var(--p-fg);
  }

  .p-topnav-link::after {
    content: '';
    position: absolute;
    right: 0;
    bottom: 0;
    left: 0;
    height: 2px;
    background: var(--p-accent);
    transform: scaleX(0);
    transition: transform var(--p-dur-slow) var(--p-ease);
  }

  .p-topnav-link:is(.is-active, :hover, :focus-visible)::after {
    transform: scaleX(1);
  }

  .p-header-end {
    display: flex;
    align-items: center;
    gap: 0.25rem;
    flex: none;
    margin-left: auto;
  }

  /* Ekesti tactile `.key` + `.key.field` controls */
  .p-key {
    display: inline-flex;
    align-items: center;
    justify-content: center;
    gap: 0.5rem;
    height: 36px;
    padding-inline: 0.65rem;
    border: 1px solid transparent;
    border-radius: var(--p-radius-sm);
    background: transparent;
    color: var(--p-fg-muted);
    font-family: var(--p-font-sans);
    font-size: 0.8125rem;
    font-weight: 500;
    text-decoration: none;
    cursor: pointer;
    transition:
      background-color var(--p-dur) var(--p-ease),
      border-color var(--p-dur) var(--p-ease),
      color var(--p-dur) var(--p-ease);
  }

  .p-key:hover,
  .p-key:focus-visible {
    color: var(--p-accent);
  }

  .p-field {
    justify-content: space-between;
    min-width: clamp(12rem, 18vw, 17rem);
    padding-right: 0.4375rem;
    margin-right: 0.5rem;
    border-color: var(--p-border);
    background: var(--p-code-bg);
  }

  .p-field:is(:hover, :focus-visible) {
    border-color: var(--p-border-strong);
    color: var(--p-fg);
  }

  .p-search-find {
    display: inline-flex;
    align-items: center;
    gap: 0.45rem;
  }

  .p-search-kbd {
    display: grid;
    place-items: center;
    min-width: 22px;
    height: 22px;
    padding-inline: 4px;
    border: 1px solid var(--p-border);
    border-radius: var(--p-radius-xs);
    background: var(--p-bg);
    color: var(--p-fg-muted);
    font-family: var(--p-font-mono);
    font-size: 0.72rem;
    font-weight: 500;
    line-height: 1;
    transition:
      background-color var(--p-dur) var(--p-ease),
      border-color var(--p-dur) var(--p-ease),
      color var(--p-dur) var(--p-ease);
  }

  .p-key:hover .p-search-kbd,
  .p-key:focus-visible .p-search-kbd {
    border-color: var(--p-border-strong);
    color: var(--p-fg);
  }

  .p-repo-link,
  .p-menu-toggle {
    flex: none;
    width: 36px;
    padding: 0;
  }

  .p-menu-toggle {
    display: none;
    width: 34px;
    height: 34px;
  }

  @media (width < 1024px) {
    .p-menu-toggle {
      display: inline-flex;
    }

    .p-topnav {
      display: none;
    }
  }

  @media (width < 640px) {
    .p-brand-mark,
    .p-brand-logo {
      height: 1.125rem;
    }

    .p-brand-title {
      font-size: 1rem;
    }

    .p-header-inner {
      gap: 0.5rem;
      padding-inline: 0.75rem;
    }

    .p-header-start {
      gap: 0.5rem;
    }

    .p-header-end {
      gap: 0.125rem;
    }

    .p-header-start :global(.p-header-version),
    .p-repo-link {
      display: none;
    }
  }

  @media (width < 768px) {
    .p-field {
      min-width: 36px;
      width: 36px;
      padding: 0;
      justify-content: center;
      margin: 0;
      border: none;
      background: transparent;
    }

    .p-search-text,
    .p-search-kbd {
      display: none;
    }
  }

  @media (width < 460px) {
    .p-header-end :global(.p-dropdown-code) {
      display: none;
    }
  }

  @media (width < 370px) {
    .p-header-end :global(.p-dropdown-caret) {
      display: none;
    }

    .p-brand-title {
      font-size: 0.9375rem;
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

  @media (width < 350px) {
    .p-brand-mark,
    .p-brand-logo {
      height: 1rem;
      max-width: 1.625rem;
    }
  }
</style>

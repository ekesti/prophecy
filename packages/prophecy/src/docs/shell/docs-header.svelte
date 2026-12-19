<!--
  @component
  Sticky Ekesti-style matte ink slab masthead built on `@ekesti/prophecy/ui`
  (`TopbarShell`, `SearchTrigger`, `GithubIcon`) with uniform 32px tactile
  `.p-key` controls, Archivo typography throughout, version switcher,
  top-level nav, locale switcher, color scheme toggle, repo link, and mobile
  drawer toggle.
-->
<script lang="ts">
  import Menu from '@lucide/svelte/icons/menu'
  import X from '@lucide/svelte/icons/x'
  import type { Snippet } from 'svelte'

  import type { DocsNavLink, DocsVersionLink } from '#src/docs/nav.ts'
  import { docsStrings } from '#src/docs/strings.ts'
  import type { Icon, SiteLogo } from '#src/spec/schema.ts'
  import { GithubIcon, SearchTrigger, TopbarShell } from '#src/ui/index.ts'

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

  const REPO_HOSTS: Readonly<Record<string, string>> = {
    'github.com': 'GitHub',
    'gitlab.com': 'GitLab',
    'codeberg.org': 'Codeberg',
  }

  function formatRepoLabel(url: string): string {
    try {
      const parsed = new URL(url)
      const host = REPO_HOSTS[parsed.hostname.toLowerCase()]
      const path = parsed.pathname.replace(/^\/+|\/+$/g, '')

      if (host) return path ? `${host}: ${path}` : host
      return path ? `${parsed.hostname}/${path}` : 'Repository'
    } catch {
      return 'Repository'
    }
  }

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
  const repoLabel = $derived(repo ? formatRepoLabel(repo.url) : '')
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
        ? 'var(--p-bar-accent, #e07a52)'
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
  <button
    type="button"
    class="p-key p-key-icon p-menu-toggle"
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
        fill="none"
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
{/snippet}

{#snippet headerNav()}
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
{/snippet}

{#snippet headerActions()}
  {#if searchEnabled}
    <SearchTrigger
      label={docsStrings.search.button()}
      shortcut={docsStrings.search.shortcut()}
      ariaLabel={docsStrings.search.button()}
      minWidth="168px"
      iconSize={14}
      onclick={onOpenSearch}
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
      aria-label={repoLabel}
      title={repoLabel}
    >
      <GithubIcon size={18} />
    </a>
  {/if}
{/snippet}

<TopbarShell
  class="p-docs-header"
  brand={headerBrand}
  nav={links.length > 0 ? headerNav : undefined}
  actions={headerActions}
/>

<style>
  :global(.p-docs-header) {
    position: fixed;
    inset: 0 0 auto;
    z-index: 50;
    height: var(--p-header-h);
    padding-inline: var(
      --p-sheet-margin,
      clamp(0.5rem, 0.25rem + 0.75vw, 1rem)
    );
    background: var(--p-bg);
    color: var(--p-bar-fg);
    font-family: var(--p-font-display);
    --p-focus-ring: var(--p-bar-accent, #e07a52);
  }

  :global(.p-docs-header .p-bar-slab) {
    height: var(--p-bar-h);
    width: 100%;
    gap: clamp(0.875rem, 2.5vw, 1.75rem);
    padding-inline: 1.5rem 0.75rem;
    border: 0;
    border-radius: 0 0 var(--p-bar-radius, 8px) var(--p-bar-radius, 8px);
    background: var(--p-bar-bg);
    box-shadow: var(--p-bar-ring, none);
    color: var(--p-bar-fg);
  }

  @media (width >= 1024px) {
    :global(.p-docs-header) {
      --p-edge: max(1rem, calc(var(--p-gutter) - 0.5rem));
      padding-inline: var(--p-edge);
    }

    :global(.p-docs-header .p-bar-slab) {
      max-width: calc(94rem - 2 * var(--p-edge));
      margin-inline: auto;
    }
  }

  :global(.p-docs-header .p-topbar-brand) {
    gap: 0.625rem;
    min-width: 0;
    flex: 0 1 auto;
  }

  :global(.p-docs-header .p-topbar-nav) {
    height: 100%;
    min-width: 0;
  }

  :global(.p-docs-header .p-topbar-actions) {
    flex: none;
    gap: 8px;
  }

  /* Keep one cohesive typeface (Archivo) across the entire ink slab. */
  :global(.p-docs-header .p-label),
  :global(.p-docs-header .p-search-kbd),
  :global(.p-docs-header .p-dropdown-code),
  :global(.p-docs-header .p-version-pill) {
    font-family: var(--p-font-display);
  }

  :global(.p-docs-header .p-header-search .p-search-kbd) {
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
    height: 25px;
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
    background: color-mix(in oklab, var(--p-bar-fg) 22%, transparent);
  }

  .p-brand-secondary {
    display: inline-flex;
    align-items: center;
    flex: none;
  }

  .p-brand:hover {
    color: var(--p-bar-accent, #e07a52);
  }

  .p-brand-logo.dark,
  :global(:root[data-theme='dark']) .p-brand-logo.paired {
    display: none;
  }

  :global(:root[data-theme='dark']) .p-brand-logo.dark {
    display: block;
  }

  .p-brand-title {
    min-width: 0;
    font-family: var(--p-font-display);
    font-size: 1.0625rem;
    font-weight: 680;
    letter-spacing: -0.028em;
    white-space: nowrap;
    overflow: hidden;
    text-overflow: ellipsis;
  }

  .p-topnav {
    display: flex;
    align-items: center;
    gap: 1.375rem;
    height: 100%;
    min-width: 0;
    overflow-x: auto;
    scrollbar-width: none;
  }

  .p-topnav-link {
    position: relative;
    display: inline-flex;
    align-items: center;
    flex: none;
    height: 100%;
    padding: 0 0.25rem;
    color: var(--p-bar-muted);
    font-family: var(--p-font-display);
    font-size: 0.875rem;
    font-weight: 500;
    text-decoration: none;
    white-space: nowrap;
    transition: color var(--p-dur) var(--p-ease);
  }

  .p-topnav-link:hover,
  .p-topnav-link:focus-visible,
  .p-topnav-link.is-active {
    color: var(--p-bar-fg);
  }

  .p-topnav-link::after {
    content: '';
    position: absolute;
    right: 0.125rem;
    bottom: 8px;
    left: 0.125rem;
    height: 2px;
    border-radius: 1px;
    background: var(--p-bar-accent, #e07a52);
    transform: scaleX(0);
    transition: transform var(--p-dur-slow) var(--p-ease);
  }

  .p-topnav-link:is(.is-active, :hover, :focus-visible)::after {
    transform: scaleX(1);
  }

  .p-menu-toggle {
    display: none;
  }

  @media (width < 1024px) {
    .p-menu-toggle {
      display: inline-flex;
    }

    :global(.p-docs-header .p-topbar-nav) {
      display: none;
    }
  }

  @media (width < 640px) {
    .p-brand-mark,
    .p-brand-logo {
      height: 1.25rem;
    }

    .p-brand-title {
      font-size: 1rem;
    }

    :global(.p-docs-header .p-bar-slab) {
      gap: 0.5rem;
      padding-inline: 10px;
    }

    :global(.p-docs-header .p-topbar-brand) {
      gap: 0.5rem;
    }

    :global(.p-docs-header .p-topbar-actions) {
      gap: 6px;
    }

    :global(header.p-docs-header .p-topbar-actions .p-header-version),
    :global(header.p-docs-header .p-topbar-actions .p-repo-link) {
      display: none;
    }
  }

  @media (width < 460px) {
    :global(header.p-docs-header .p-topbar-actions .p-dropdown-code) {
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
    :global(header.p-docs-header .p-topbar-actions .p-dropdown-caret) {
      display: none;
    }

    :global(header.p-docs-header .p-topbar-actions .p-locale-trigger) {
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

<!--
  @component
  Responsive left navigation sidebar: sticky rail on desktop/tablet
  (`>= 1024px`) and accessible slide-over drawer on mobile (`< 1024px`).
-->
<script lang="ts">
  import X from '@lucide/svelte/icons/x'

  import type {
    DocsCollectionTab,
    DocsNavLink,
    DocsNavNode,
    DocsVersionLink,
  } from '#src/docs/nav.ts'
  import { docsStrings } from '#src/docs/strings.ts'
  import { GithubIcon } from '#src/ui/index.ts'

  import { isExternalHref, scrollReveal } from './helpers.ts'
  import type { DocsRepoConfig } from './helpers.ts'
  import { reveal } from './motion.ts'
  import SidebarTree from './sidebar-tree.svelte'
  import VersionSwitcher from './version-switcher.svelte'

  interface Props {
    readonly home?: DocsNavNode
    readonly tree: readonly DocsNavNode[]
    readonly collections: readonly DocsCollectionTab[]
    readonly outlines?: Readonly<Record<string, readonly DocsNavNode[]>>
    readonly nav?: readonly DocsNavLink[]
    readonly versions?: readonly DocsVersionLink[]
    readonly repo?: DocsRepoConfig
    readonly currentSlug: string
    readonly open: boolean
    readonly onClose: () => void
  }

  let {
    home,
    tree,
    collections,
    outlines,
    nav = [],
    versions = [],
    repo,
    currentSlug,
    open,
    onClose,
  }: Props = $props()

  function formatRepoLabel(url: string): string {
    try {
      const path = new URL(url).pathname.replace(/^\/+|\/+$/g, '')

      return path || 'GitHub'
    } catch {
      return 'GitHub'
    }
  }

  const REPO_HOSTS: Readonly<Record<string, string>> = {
    'github.com': 'GitHub',
    'gitlab.com': 'GitLab',
    'codeberg.org': 'Codeberg',
  }

  function formatRepoAccessibleLabel(url: string): string {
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

  const repoLabel = $derived(repo ? formatRepoLabel(repo.url) : '')
  const repoAriaLabel = $derived(
    repo ? formatRepoAccessibleLabel(repo.url) : '',
  )
  const grouped = $derived(
    Boolean(home) || collections.length > 1 || !collections[0]?.active,
  )
  const roots = $derived.by(() => {
    if (home) return [home]
    if (grouped && collections.some((item) => item.active)) return []
    return tree
  })
  const extra = $derived(
    nav.filter(
      (link) =>
        link.href !== repo?.url &&
        !roots.some((item) => item.href === link.href) &&
        !collections.some((item) => item.href === link.href),
    ),
  )

  let closeBtn = $state<HTMLButtonElement | undefined>(undefined)

  function handleWindowKeydown(event: KeyboardEvent): void {
    if (open && event.key === 'Escape') {
      event.preventDefault()
      onClose()
    }
  }

  $effect(() => {
    if (!open || typeof document === 'undefined') return
    const previous = document.body.style.overflow

    document.body.style.overflow = 'hidden'
    closeBtn?.focus()
    return () => {
      document.body.style.overflow = previous
    }
  })
</script>

<svelte:window onkeydown={handleWindowKeydown} />

{#snippet sidebarContent(onNavigate?: () => void)}
  {#if roots.length}
    <div class="p-root-tree">
      <SidebarTree nodes={roots} {currentSlug} {onNavigate} />
    </div>
  {/if}
  {#if grouped && collections.length}
    <div
      class="p-collections"
      role="navigation"
      aria-label={docsStrings.nav.collections()}
    >
      <ul class="p-collections-list">
        {#each collections as item (item.id)}
          {@const pages = item.active ? tree : outlines?.[item.id]}
          <li>
            <a
              href={item.href}
              class="p-collection-tab"
              class:is-active={item.active}
              aria-current={item.active ? 'true' : undefined}
              onclick={onNavigate}
            >
              {item.title}
            </a>
            {#if pages?.length}
              <SidebarTree nodes={pages} {currentSlug} {onNavigate} />
            {/if}
          </li>
        {/each}
      </ul>
    </div>
  {/if}
{/snippet}

<!-- Desktop / tablet sticky sidebar -->
<aside class="p-sidebar" aria-label={docsStrings.nav.sidebar()}>
  <div class="p-sidebar-scroll p-thin-scroll" use:scrollReveal>
    {@render sidebarContent(undefined)}
  </div>
</aside>

<!-- Mobile slide-over drawer -->
{#if open}
  <div class="p-drawer-root">
    <button
      type="button"
      class="p-drawer-backdrop"
      transition:reveal={'scrim'}
      aria-label={docsStrings.nav.closeMenu()}
      onclick={onClose}
    ></button>
    <div
      class="p-drawer"
      transition:reveal={'drawer'}
      role="dialog"
      aria-modal="true"
      aria-label={docsStrings.nav.sidebar()}
    >
      <header class="p-drawer-head">
        <span class="p-kicker">{docsStrings.nav.sidebar()}</span>
        <button
          bind:this={closeBtn}
          type="button"
          class="p-key p-key-icon p-drawer-close"
          aria-label={docsStrings.nav.closeMenu()}
          onclick={onClose}
        >
          <X size={16} strokeWidth={2} aria-hidden="true" />
        </button>
      </header>

      {#if versions.length > 0 || repo}
        <div class="p-drawer-meta">
          {#if versions.length > 0}
            <VersionSwitcher {versions} />
          {/if}
          {#if repo}
            <a
              href={repo.url}
              class="p-key p-drawer-repo"
              target="_blank"
              rel="noopener noreferrer"
              aria-label={repoAriaLabel}
              title={repoAriaLabel}
            >
              <GithubIcon size={14} />
              <span class="p-drawer-repo-label">{repoLabel}</span>
            </a>
          {/if}
        </div>
      {/if}

      <div class="p-drawer-scroll p-thin-scroll">
        {#if extra.length > 0}
          <ul class="p-drawer-nav">
            {#each extra as link (`${link.href}-${link.label}`)}
              {@const external = isExternalHref(link.href)}
              <li>
                <a
                  href={link.href}
                  target={external ? '_blank' : undefined}
                  rel={external ? 'noopener noreferrer' : undefined}
                  class="p-drawer-nav-link"
                  class:is-active={link.active}
                  onclick={onClose}
                >
                  {link.label}
                </a>
              </li>
            {/each}
          </ul>
        {/if}

        {@render sidebarContent(onClose)}
      </div>
    </div>
  </div>
{/if}

<style>
  .p-sidebar {
    position: sticky;
    top: var(--p-header-h);
    height: calc(100dvh - var(--p-header-h));
    width: var(--p-sidebar-w);
    flex: none;
  }

  .p-sidebar-scroll {
    height: 100%;
    margin-right: 0.25rem;
    overflow-y: auto;
    overscroll-behavior: contain;
    padding: 1.5rem 0.75rem 2.5rem max(1rem, calc(var(--p-gutter) - 0.5rem));
  }

  .p-root-tree {
    margin-bottom: 0.875rem;
  }

  .p-collections-list :global(li > .p-tree:not(.is-nested)) {
    margin-block: 0.25rem 1rem;
  }

  .p-collections-list {
    display: flex;
    flex-direction: column;
    gap: 0.125rem;
    margin: 0;
    padding: 0;
    list-style: none;
  }

  .p-collection-tab {
    display: block;
    padding: 0.25rem 0.5rem 0.125rem;
    color: var(--p-fg-subtle);
    font-size: 0.6875rem;
    line-height: 1.4;
    font-weight: 650;
    letter-spacing: 0.06em;
    text-transform: uppercase;
    overflow-wrap: break-word;
    text-decoration: none;
    transition: color var(--p-dur) var(--p-ease);
  }

  .p-collection-tab:hover,
  .p-collection-tab:focus-visible,
  .p-collection-tab.is-active:only-child {
    color: var(--p-accent);
  }

  .p-collection-tab.is-active {
    color: var(--p-fg);
  }

  .p-collection-tab:only-child {
    margin-bottom: 0.25rem;
  }

  /* Mobile drawer */
  .p-drawer-root {
    position: fixed;
    inset: 0;
    z-index: 80;
    display: none;
  }

  .p-drawer-backdrop {
    position: fixed;
    inset: 0;
    z-index: 0;
    border: 0;
    padding: 0;
    background: color-mix(in oklab, var(--p-ink) 52%, transparent);
    cursor: default;
  }

  .p-drawer {
    --p-key-bg: var(--p-surface);
    --p-key-fg: var(--p-fg-muted);
    --p-key-ring: var(--p-border-strong);
    --p-key-active-bg: var(--p-fg);
    --p-key-active-fg: var(--p-bg);
    --p-key-active-ring: transparent;
    --p-focus-ring: var(--p-accent);
    position: fixed;
    top: 0;
    bottom: 0;
    left: 0;
    z-index: 1;
    isolation: isolate;
    display: flex;
    flex-direction: column;
    width: min(336px, 90vw);
    border-right: 1px solid var(--p-border-strong);
    box-shadow: var(--p-elevation);
    background-color: var(--p-bg);
    color: var(--p-fg);
  }

  .p-drawer-head {
    display: flex;
    align-items: center;
    justify-content: space-between;
    gap: 0.75rem;
    height: var(--p-header-h);
    padding: 0 0.875rem 0 1.125rem;
    border-bottom: 1px solid var(--p-border);
    flex: none;
  }

  .p-drawer-head .p-kicker {
    min-width: 0;
    overflow: hidden;
    text-overflow: ellipsis;
    white-space: nowrap;
  }

  .p-drawer-meta {
    display: none;
    flex-wrap: wrap;
    align-items: center;
    justify-content: space-between;
    gap: 0.5rem;
    padding: 0.625rem 0.875rem 0.625rem 1.125rem;
    border-bottom: 1px solid var(--p-border);
    flex: none;
  }

  .p-drawer-repo {
    flex: 0 1 auto;
    min-width: 0;
    max-width: 100%;
    overflow: hidden;
    gap: 0.375rem;
    padding-inline: 0.5625rem;
    font-family: var(--p-font-mono);
    font-size: 0.72rem;
    font-weight: 500;
  }

  .p-drawer-repo :global(svg) {
    flex: none;
  }

  .p-drawer-repo-label {
    overflow: hidden;
    text-overflow: ellipsis;
    white-space: nowrap;
  }

  .p-drawer-scroll {
    flex: 1;
    overflow-y: auto;
    overscroll-behavior: contain;
    padding: 1.5rem 1.125rem 2.5rem;
  }

  .p-drawer-nav {
    display: flex;
    flex-direction: column;
    gap: 2px;
    margin: 0 0 1rem;
    padding: 0 0 0.875rem;
    list-style: none;
    border-bottom: 1px solid var(--p-border);
  }

  .p-drawer-nav-link {
    display: block;
    padding: 0.625rem 0;
    color: var(--p-fg-muted);
    font-size: var(--p-text-sm);
    font-weight: 600;
    overflow-wrap: break-word;
    text-decoration: none;
  }

  .p-drawer-nav-link:is(.is-active, :hover, :focus-visible) {
    color: var(--p-accent);
  }

  @media (width < 1024px) {
    .p-sidebar {
      display: none;
    }

    .p-drawer-root {
      display: block;
    }

    .p-collection-tab {
      padding-block: 0.5rem;
    }
  }

  @media (width < 640px) {
    .p-drawer-meta {
      display: flex;
    }
  }
</style>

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

  const repoLabel = $derived(repo ? formatRepoLabel(repo.url) : '')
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
  <div class="p-sidebar-scroll" use:scrollReveal>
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
          class="p-drawer-close"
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
              class="p-drawer-repo"
              target="_blank"
              rel="noopener noreferrer"
              aria-label={repo.url}
              title={repo.url}
            >
              <svg
                width="14"
                height="14"
                viewBox="0 0 16 16"
                aria-hidden="true"
              >
                <path
                  fill="currentColor"
                  d="M8 0C3.58 0 0 3.58 0 8c0 3.54 2.29 6.53 5.47 7.59.4.07.55-.17.55-.38 0-.19-.01-.82-.01-1.49-2.01.37-2.53-.49-2.69-.94-.09-.23-.48-.94-.82-1.13-.28-.15-.68-.52-.01-.53.63-.01 1.08.58 1.23.82.72 1.21 1.87.87 2.33.66.07-.52.28-.87.51-1.07-1.78-.2-3.64-.89-3.64-3.95 0-.87.31-1.59.82-2.15-.08-.2-.36-1.02.08-2.12 0 0 .67-.21 2.2.82a7.65 7.65 0 0 1 2-.27c.68 0 1.36.09 2 .27 1.53-1.04 2.2-.82 2.2-.82.44 1.1.16 1.92.08 2.12.51.56.82 1.27.82 2.15 0 3.07-1.87 3.75-3.65 3.95.29.25.54.73.54 1.48 0 1.07-.01 1.93-.01 2.2 0 .21.15.46.55.38A8.013 8.013 0 0 0 16 8c0-4.42-3.58-8-8-8Z"
                />
              </svg>
              <span class="p-drawer-repo-label">{repoLabel}</span>
            </a>
          {/if}
        </div>
      {/if}

      <div class="p-drawer-scroll">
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
    margin-right: 0.375rem;
    overflow-y: auto;
    overscroll-behavior: contain;
    padding: var(--p-inset) 1.375rem 2.5rem var(--p-gutter);
    scrollbar-width: thin;
    scrollbar-color: transparent transparent;
  }

  .p-sidebar-scroll:global([data-scrolling='true']) {
    scrollbar-color: color-mix(in oklab, var(--p-fg) 22%, transparent)
      transparent;
  }

  .p-sidebar-scroll::-webkit-scrollbar {
    width: 5px;
    background: transparent;
  }

  .p-sidebar-scroll::-webkit-scrollbar-track {
    background: transparent;
  }

  .p-sidebar-scroll::-webkit-scrollbar-thumb {
    border-radius: 999px;
    background: transparent;
  }

  .p-sidebar-scroll:global(
      [data-scrolling='true']
    )::-webkit-scrollbar-thumb {
    background: color-mix(in oklab, var(--p-fg) 22%, transparent);
  }

  .p-sidebar-scroll:global(
      [data-scrolling='true']
    )::-webkit-scrollbar-thumb:hover {
    background: color-mix(in oklab, var(--p-fg) 38%, transparent);
  }

  .p-root-tree {
    margin-bottom: 1.25rem;
    border-left: 1px solid var(--p-border);
  }

  .p-collections-list :global(li > .p-tree:not(.is-nested)) {
    margin-block: 0.625rem 1.375rem;
    border-left: 1px solid var(--p-border);
  }

  .p-collections-list {
    display: flex;
    flex-direction: column;
    gap: 2px;
    margin: 0;
    padding: 0;
    list-style: none;
  }

  .p-collection-tab {
    display: block;
    color: var(--p-fg);
    font-size: var(--p-text-sm);
    line-height: 1.5;
    font-weight: 620;
    overflow-wrap: anywhere;
    text-decoration: none;
    transition: color var(--p-dur) var(--p-ease);
  }

  .p-collection-tab:hover,
  .p-collection-tab:focus-visible,
  .p-collection-tab.is-active:only-child {
    color: var(--p-accent);
  }

  .p-collection-tab:only-child {
    margin-bottom: 1rem;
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
    border: 0;
    padding: 0;
    background: color-mix(in oklab, #000 48%, transparent);
    cursor: default;
  }

  .p-drawer {
    position: fixed;
    top: 0;
    bottom: 0;
    left: 0;
    display: flex;
    flex-direction: column;
    width: min(336px, 90vw);
    border-right: 1px solid var(--p-border-strong);
    background: var(--p-bg);
    color: var(--p-fg);
  }

  .p-drawer-head {
    display: flex;
    align-items: center;
    justify-content: space-between;
    height: var(--p-header-h);
    padding: 0 0.875rem 0 1.125rem;
    border-bottom: 1px solid var(--p-border);
    flex: none;
  }

  .p-drawer-meta {
    display: none;
    align-items: center;
    justify-content: space-between;
    gap: 0.5rem;
    padding: 0.625rem 0.875rem 0.625rem 1.125rem;
    border-bottom: 1px solid var(--p-border);
    flex: none;
  }

  .p-drawer-repo {
    display: inline-flex;
    align-items: center;
    gap: 0.35rem;
    min-width: 0;
    height: 2rem;
    padding-inline: 0.4375rem;
    color: var(--p-fg-muted);
    font-family: var(--p-font-mono);
    font-size: 0.72rem;
    font-weight: 500;
    text-decoration: none;
    transition: color var(--p-dur) var(--p-ease);
  }

  .p-drawer-repo:hover,
  .p-drawer-repo:focus-visible {
    color: var(--p-accent);
  }

  .p-drawer-repo svg {
    flex: none;
  }

  .p-drawer-repo-label {
    overflow: hidden;
    text-overflow: ellipsis;
    white-space: nowrap;
  }

  .p-drawer-close {
    display: inline-flex;
    align-items: center;
    justify-content: center;
    width: 40px;
    height: 40px;
    padding: 0;
    border: 0;
    background: transparent;
    color: var(--p-fg-muted);
    cursor: pointer;
    transition: color var(--p-dur) var(--p-ease);
  }

  .p-drawer-close:hover,
  .p-drawer-close:focus-visible {
    color: var(--p-fg);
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

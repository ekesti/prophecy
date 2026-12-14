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
  } from '#src/docs/nav.ts'
  import { docsStrings } from '#src/docs/strings.ts'

  import { isExternalHref } from './helpers.ts'
  import SidebarTree from './sidebar-tree.svelte'

  interface Props {
    readonly tree: readonly DocsNavNode[]
    readonly collections: readonly DocsCollectionTab[]
    readonly nav?: readonly DocsNavLink[]
    readonly currentSlug: string
    readonly open: boolean
    readonly onClose: () => void
  }

  let {
    tree,
    collections,
    nav = [],
    currentSlug,
    open,
    onClose,
  }: Props = $props()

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
  {#if collections.length > 1}
    <div
      class="p-collections"
      role="navigation"
      aria-label={docsStrings.nav.collections()}
    >
      <span class="p-collections-label p-kicker">
        {docsStrings.nav.collections()}
      </span>
      <ul class="p-collections-list">
        {#each collections as item (item.id)}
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
          </li>
        {/each}
      </ul>
    </div>
  {/if}

  <SidebarTree nodes={tree} {currentSlug} {onNavigate} />
{/snippet}

<!-- Desktop / tablet sticky sidebar -->
<aside class="p-sidebar" aria-label={docsStrings.nav.sidebar()}>
  <div class="p-sidebar-scroll">
    {@render sidebarContent(undefined)}
  </div>
</aside>

<!-- Mobile slide-over drawer -->
{#if open}
  <div class="p-drawer-root">
    <button
      type="button"
      class="p-drawer-backdrop"
      aria-label={docsStrings.nav.closeMenu()}
      onclick={onClose}
    ></button>
    <div
      class="p-drawer"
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

      <div class="p-drawer-scroll">
        {#if nav.length > 0 && collections.length <= 1}
          <ul class="p-drawer-nav">
            {#each nav as link (`${link.href}-${link.label}`)}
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
    border-right: 1px solid var(--p-border);
    background: var(--p-bg);
  }

  .p-sidebar-scroll {
    height: 100%;
    overflow-y: auto;
    overscroll-behavior: contain;
    padding: 1.25rem 0.875rem 2.5rem;
    scrollbar-width: thin;
    scrollbar-color: var(--p-border-strong) transparent;
  }

  .p-collections {
    margin-bottom: 1.125rem;
    padding-bottom: 1rem;
    border-bottom: 1px solid var(--p-border);
  }

  .p-collections-label {
    display: block;
    margin-bottom: 0.45rem;
    padding-inline: 0.5rem;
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
    display: flex;
    align-items: center;
    padding: 0.4rem 0.625rem;
    border: 1px solid transparent;
    border-radius: var(--p-radius-sm);
    color: var(--p-fg-muted);
    font-size: var(--p-text-sm);
    font-weight: 550;
    text-decoration: none;
    transition:
      background-color var(--p-dur) var(--p-ease),
      border-color var(--p-dur) var(--p-ease),
      color var(--p-dur) var(--p-ease);
  }

  .p-collection-tab:hover,
  .p-collection-tab:focus-visible {
    background: var(--p-surface);
    color: var(--p-fg);
  }

  .p-collection-tab.is-active {
    border-color: var(--p-border);
    background: var(--p-surface);
    color: var(--p-accent);
    font-weight: 700;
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
    width: min(300px, 86vw);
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

  .p-drawer-close {
    display: inline-flex;
    align-items: center;
    justify-content: center;
    width: 32px;
    height: 32px;
    padding: 0;
    border: 1px solid var(--p-border);
    border-radius: var(--p-radius-md);
    background: var(--p-surface);
    color: var(--p-fg-muted);
    cursor: pointer;
  }

  .p-drawer-close:hover,
  .p-drawer-close:focus-visible {
    border-color: var(--p-border-strong);
    color: var(--p-fg);
  }

  .p-drawer-scroll {
    flex: 1;
    overflow-y: auto;
    overscroll-behavior: contain;
    padding: 1rem 0.875rem 2.5rem;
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
    padding: 0.4rem 0.625rem;
    border-radius: var(--p-radius-sm);
    color: var(--p-fg-muted);
    font-size: var(--p-text-sm);
    font-weight: 600;
    text-decoration: none;
  }

  .p-drawer-nav-link.is-active {
    background: var(--p-accent-soft);
    color: var(--p-accent);
  }

  @media (width < 1024px) {
    .p-sidebar {
      display: none;
    }

    .p-drawer-root {
      display: block;
    }
  }
</style>

<!--
  @component
  Desktop left navigation sidebar (`>= 1024px`). On mobile (`< 1024px`),
  navigation opens from the header dropdown owned by `SiteShell`.
-->
<script lang="ts">
  import type { DocsCollectionTab, DocsNavNode } from '#src/docs/nav.ts'
  import { docsStrings } from '#src/docs/strings.ts'
  import type { ProphecySlots } from '#src/plugin.ts'

  import { resolveSlotComponent, scrollReveal } from './helpers.ts'
  import SidebarTree from './sidebar-tree.svelte'

  interface Props {
    readonly home?: DocsNavNode
    readonly pages?: readonly DocsNavNode[]
    readonly tree: readonly DocsNavNode[]
    readonly collections: readonly DocsCollectionTab[]
    readonly outlines?: Readonly<Record<string, readonly DocsNavNode[]>>
    readonly currentSlug: string
    readonly slots?: ProphecySlots
  }

  let {
    home,
    pages = [],
    tree,
    collections,
    outlines,
    currentSlug,
    slots,
  }: Props = $props()

  const SidebarTopSlot = $derived(resolveSlotComponent(slots, 'sidebarTop'))
  const SidebarBottomSlot = $derived(
    resolveSlotComponent(slots, 'sidebarBottom'),
  )

  const grouped = $derived(
    Boolean(home) ||
      pages.length > 0 ||
      collections.length > 1 ||
      !collections[0]?.active,
  )
  const roots = $derived.by(() => {
    const top = home ? [home, ...pages] : pages

    if (top.length > 0) return top
    if (grouped && collections.some((item) => item.active)) return []
    return tree
  })
</script>

<aside
  class="p-sidebar p-pane is-start"
  aria-label={docsStrings.nav.sidebar()}
>
  <div class="p-sidebar-scroll p-thin-scroll" use:scrollReveal>
    {#if SidebarTopSlot}
      <div class="p-sidebar-slot">
        <SidebarTopSlot />
      </div>
    {/if}
    {#if roots.length}
      <div class="p-root-tree">
        <SidebarTree nodes={roots} {currentSlug} />
      </div>
    {/if}
    {#if grouped && collections.length}
      <nav
        class="p-collections"
        aria-label={docsStrings.nav.collectionNav()}
      >
        <ul class="p-collections-list">
          {#each collections as item (item.id)}
            {@const items = item.active ? tree : outlines?.[item.id]}
            <li>
              <a
                href={item.href}
                class="p-collection-tab"
                class:is-active={item.active}
                aria-current={item.active ? 'true' : undefined}
              >
                {item.title}
              </a>
              {#if items?.length}
                <SidebarTree nodes={items} {currentSlug} />
              {/if}
            </li>
          {/each}
        </ul>
      </nav>
    {/if}
    {#if SidebarBottomSlot}
      <div class="p-sidebar-slot">
        <SidebarBottomSlot />
      </div>
    {/if}
  </div>
</aside>

<style>
  .p-sidebar-scroll {
    flex: 1;
    min-height: 0;
    overflow-y: auto;
    overscroll-behavior: contain;
    padding: 1rem 0.625rem 1.25rem 0.875rem;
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

  @media (width < 1024px) {
    .p-sidebar {
      display: none;
    }
  }
</style>

<!--
  @component
  Recursive collapsible sidebar navigation tree with active vermilion
  accent rail, badge pills, and untranslated fallback indicators.
-->
<script lang="ts">
  import ChevronRight from '@lucide/svelte/icons/chevron-right'
  import { prefersReducedMotion } from 'svelte/motion'
  import { SvelteMap } from 'svelte/reactivity'
  import { slide } from 'svelte/transition'

  import type { DocsNavNode } from '#src/docs/nav.ts'
  import { docsStrings } from '#src/docs/strings.ts'

  import { treeContainsSlug } from './helpers.ts'
  import SidebarTree from './sidebar-tree.svelte'

  interface Props {
    readonly nodes: readonly DocsNavNode[]
    readonly currentSlug: string
    readonly depth?: number
    readonly onNavigate?: () => void
  }

  let { nodes, currentSlug, depth = 0, onNavigate }: Props = $props()

  const toggles = new SvelteMap<string, boolean>()

  function isExpanded(node: DocsNavNode): boolean {
    const manual = toggles.get(node.slug)

    if (manual !== undefined) return manual
    if (treeContainsSlug(node, currentSlug)) return true
    return node.collapsed !== true
  }

  function toggleGroup(node: DocsNavNode): void {
    toggles.set(node.slug, !isExpanded(node))
  }
</script>

<ul class="p-tree" class:is-nested={depth > 0}>
  {#each nodes as node (`${node.slug}-${node.name}`)}
    {@const active = node.slug === currentSlug}
    {@const hasChildren = node.children.length > 0}
    {@const expanded = hasChildren && isExpanded(node)}
    <li class="p-tree-item" class:is-section={depth === 0 && hasChildren}>
      {#if hasChildren && node.href}
        <div class="p-tree-branch" class:is-active={active}>
          <a
            href={node.href}
            class="p-tree-link"
            class:is-active={active}
            aria-current={active ? 'page' : undefined}
            onclick={onNavigate}
          >
            <span class="p-tree-label">{node.title}</span>
            {#if node.badge}
              <span class="p-tree-badge">{node.badge}</span>
            {/if}
            {#if node.fallback}
              <span
                class="p-tree-fallback"
                title={docsStrings.page.untranslated()}
                aria-label={docsStrings.page.untranslated()}
              ></span>
            {/if}
          </a>
          <button
            type="button"
            class="p-tree-toggle"
            aria-expanded={expanded}
            aria-label={node.title}
            onclick={() => toggleGroup(node)}
          >
            <ChevronRight
              size={13}
              strokeWidth={2}
              class="p-tree-caret {expanded ? 'is-open' : ''}"
              aria-hidden="true"
            />
          </button>
        </div>
      {:else if hasChildren}
        <button
          type="button"
          class="p-tree-group"
          aria-expanded={expanded}
          onclick={() => toggleGroup(node)}
        >
          <span class="p-tree-label">{node.title}</span>
          {#if node.badge}
            <span class="p-tree-badge">{node.badge}</span>
          {/if}
          <ChevronRight
            size={13}
            strokeWidth={2}
            class="p-tree-caret {expanded ? 'is-open' : ''}"
            aria-hidden="true"
          />
        </button>
      {:else if node.href}
        <a
          href={node.href}
          class="p-tree-link"
          class:is-active={active}
          aria-current={active ? 'page' : undefined}
          onclick={onNavigate}
        >
          <span class="p-tree-label">{node.title}</span>
          {#if node.badge}
            <span class="p-tree-badge">{node.badge}</span>
          {/if}
          {#if node.fallback}
            <span
              class="p-tree-fallback"
              title={docsStrings.page.untranslated()}
              aria-label={docsStrings.page.untranslated()}
            ></span>
          {/if}
        </a>
      {:else}
        <span class="p-tree-static">{node.title}</span>
      {/if}

      {#if expanded}
        <div
          transition:slide={{
            duration: prefersReducedMotion.current ? 0 : 180,
          }}
        >
          <SidebarTree
            nodes={node.children}
            {currentSlug}
            depth={depth + 1}
            {onNavigate}
          />
        </div>
      {/if}
    </li>
  {/each}
</ul>

<style>
  .p-tree {
    margin: 0;
    padding: 0;
    list-style: none;
    display: flex;
    flex-direction: column;
    gap: 2px;
  }

  .p-tree.is-nested {
    margin-top: 2px;
    margin-left: 0.65rem;
    border-left: 1px solid var(--p-border);
  }

  .p-tree-item.is-section + .p-tree-item.is-section {
    margin-top: 0.75rem;
  }

  .p-tree-branch {
    display: flex;
    align-items: center;
    gap: 2px;
  }

  .p-tree-branch .p-tree-link {
    flex: 1;
    min-width: 0;
  }

  .p-tree-link,
  .p-tree-group,
  .p-tree-static {
    position: relative;
    display: flex;
    align-items: center;
    gap: 0.45rem;
    width: 100%;
    padding: 0.475rem 0.25rem 0.475rem 1rem;
    border: 0;
    background: transparent;
    color: var(--p-fg-muted);
    font-family: var(--p-font-sans);
    font-size: var(--p-text-sm);
    font-weight: 450;
    line-height: 1.4;
    text-align: left;
    text-decoration: none;
    transition: color var(--p-dur) var(--p-ease);
  }

  .p-tree-group {
    cursor: pointer;
    font-weight: 600;
    color: var(--p-fg);
  }

  .p-tree-link:hover,
  .p-tree-link:focus-visible,
  .p-tree-group:hover,
  .p-tree-group:focus-visible {
    color: var(--p-fg);
  }

  .p-tree-link.is-active {
    color: var(--p-accent);
  }

  .p-tree-label {
    flex: 1;
    min-width: 0;
    overflow-wrap: break-word;
  }

  .p-tree-static {
    overflow-wrap: break-word;
  }

  .p-tree-badge {
    flex: none;
    color: var(--p-fg-subtle);
    font-size: var(--p-text-xs);
    font-variant-numeric: tabular-nums;
    line-height: 1.2;
    white-space: nowrap;
  }

  .p-tree-fallback {
    flex: none;
    width: 6px;
    height: 6px;
    border-radius: 50%;
    background: var(--p-fg-subtle);
    opacity: 0.7;
  }

  .p-tree-toggle {
    display: inline-flex;
    align-items: center;
    justify-content: center;
    flex: none;
    width: 26px;
    height: 26px;
    padding: 0;
    border: 0;
    border-radius: var(--p-radius-sm);
    background: transparent;
    color: var(--p-fg-subtle);
    cursor: pointer;
    transition: color var(--p-dur) var(--p-ease);
  }

  .p-tree-toggle:hover,
  .p-tree-toggle:focus-visible {
    color: var(--p-accent);
  }

  .p-tree :global(.p-tree-caret) {
    flex: none;
    transition: rotate var(--p-dur) var(--p-ease);
  }

  .p-tree :global(.p-tree-caret.is-open) {
    rotate: 90deg;
  }

  @media (width < 1024px) {
    .p-tree-link,
    .p-tree-group,
    .p-tree-toggle {
      min-height: 44px;
    }
  }
</style>

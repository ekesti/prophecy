<!--
  @component
  Compact recursive collapsible sidebar navigation tree with single-line
  scannability, subtle hover/active pills, and a clean nested guide rail.
-->
<script lang="ts">
  import ChevronRight from '@lucide/svelte/icons/chevron-right'
  import { prefersReducedMotion } from 'svelte/motion'
  import { SvelteMap } from 'svelte/reactivity'
  import { slide } from 'svelte/transition'

  import type { DocsNavNode } from '../nav'
  import { docsStrings } from '../strings'
  import { treeContainsSlug } from './helpers'
  import SidebarTree from './sidebar-tree.svelte'

  export interface Props {
    readonly nodes: readonly DocsNavNode[]
    readonly currentSlug: string
    readonly depth?: number
    readonly onNavigate?: () => void
  }

  let { nodes, currentSlug, depth = 0, onNavigate }: Props = $props()

  const toggles = new SvelteMap<string, boolean>()

  function is_expanded(node: DocsNavNode): boolean {
    const manual = toggles.get(node.slug)

    if (manual !== undefined) return manual
    if (treeContainsSlug(node, currentSlug)) return true
    return node.collapsed !== true
  }

  function toggle_group(node: DocsNavNode): void {
    toggles.set(node.slug, !is_expanded(node))
  }

  function node_title(node: DocsNavNode): string {
    return node.badge ? `${node.title} · ${node.badge}` : node.title
  }

  function is_modified_click(event: MouseEvent): boolean {
    return event.metaKey || event.ctrlKey || event.shiftKey || event.altKey
  }

  function handle_branch_click(
    event: MouseEvent,
    node: DocsNavNode,
    active: boolean,
    expanded: boolean,
  ): void {
    if (is_modified_click(event)) return
    if (active && expanded) {
      event.preventDefault()
      toggle_group(node)
      return
    }
    toggles.set(node.slug, true)
    onNavigate?.()
  }
</script>

<ul class="p-tree" class:is-nested={depth > 0}>
  {#each nodes as node (`${node.slug}-${node.name}`)}
    {#if node.divider !== undefined}
      <li
        class="p-tree-divider"
        role={node.divider ? undefined : 'presentation'}
      >
        {#if node.divider}
          <span class="p-tree-divider-label">{node.divider}</span>
        {:else}
          <span class="p-tree-divider-rule" aria-hidden="true"></span>
        {/if}
      </li>
    {:else}
      {@const active = node.slug === currentSlug}
      {@const hasChildren = node.children.length > 0}
      {@const expanded = hasChildren && is_expanded(node)}
      <li class="p-tree-item" class:is-section={depth === 0 && hasChildren}>
        {#if hasChildren && node.href}
          <div class="p-tree-branch" class:is-active={active}>
            <a
              href={node.href}
              class="p-tree-link is-branch"
              class:is-active={active}
              aria-current={active ? 'page' : undefined}
              title={node_title(node)}
              onclick={(event) =>
                handle_branch_click(event, node, active, expanded)
              }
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
              aria-label={docsStrings.nav.toggleSection({
                title: node.title,
              })}
              onclick={() => toggle_group(node)}
            >
              <ChevronRight
                size={12}
                strokeWidth={1.9}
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
            title={node_title(node)}
            onclick={() => toggle_group(node)}
          >
            <span class="p-tree-label">{node.title}</span>
            {#if node.badge}
              <span class="p-tree-badge">{node.badge}</span>
            {/if}
            <ChevronRight
              size={12}
              strokeWidth={1.9}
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
            title={node_title(node)}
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
              duration: prefersReducedMotion.current ? 0 : 150,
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
    {/if}
  {/each}
</ul>

<style>
  .p-tree {
    margin: 0;
    padding: 0;
    list-style: none;
    display: flex;
    flex-direction: column;
    gap: 1px;
  }

  .p-tree.is-nested {
    margin: 1px 0 0.25rem 0.625rem;
    padding-left: 0.375rem;
    border-left: 1px solid color-mix(in oklab, var(--p-fg) 10%, transparent);
  }

  .p-tree-item.is-section + .p-tree-item.is-section {
    margin-top: 0.25rem;
  }

  .p-tree-divider {
    margin: 0.75rem 0 0.25rem;
    padding: 0 0.5rem;
  }

  .p-tree-divider:first-child {
    margin-top: 0.125rem;
  }

  .p-tree-divider-label {
    display: block;
    color: var(--p-fg-subtle);
    font-size: 0.6875rem;
    font-weight: 650;
    letter-spacing: 0.06em;
    line-height: 1.4;
    text-transform: uppercase;
  }

  .p-tree-divider-rule {
    display: block;
    height: 1px;
    margin-block: 0.375rem;
    background: var(--p-border);
  }

  .p-tree-badge {
    flex: none;
    padding: 0.0625rem 0.35rem;
    border-radius: 999px;
    background: var(--p-accent-soft);
    color: var(--p-accent-text, var(--p-accent));
    font-size: 0.65rem;
    font-weight: 600;
    line-height: 1.35;
    white-space: nowrap;
  }

  .p-tree-branch {
    display: flex;
    align-items: center;
    gap: 2px;
    border-radius: var(--p-radius-sm);
    transition: background-color var(--p-dur) var(--p-ease);
  }

  .p-tree-branch:hover {
    background: color-mix(in oklab, var(--p-fg) 4%, transparent);
  }

  .p-tree-branch.is-active {
    background: color-mix(in oklab, var(--p-accent) 9%, transparent);
  }

  .p-tree-branch .p-tree-link {
    flex: 1;
    min-width: 0;
  }

  .p-tree-branch .p-tree-link:hover,
  .p-tree-branch .p-tree-link.is-active {
    background: transparent;
  }

  .p-tree-link,
  .p-tree-group,
  .p-tree-static {
    position: relative;
    display: flex;
    align-items: center;
    gap: 0.375rem;
    width: 100%;
    padding: 0.275rem 0.5rem;
    border: 0;
    border-radius: var(--p-radius-sm);
    background: transparent;
    color: var(--p-fg-muted);
    font-family: var(--p-font-sans);
    font-size: 0.8125rem;
    font-weight: 430;
    line-height: 1.35;
    text-align: left;
    text-decoration: none;
    transition:
      color var(--p-dur) var(--p-ease),
      background-color var(--p-dur) var(--p-ease);
  }

  .p-tree-link.is-branch,
  .p-tree-group {
    font-weight: 560;
    color: var(--p-fg);
  }

  .p-tree-group {
    cursor: pointer;
  }

  .p-tree-link:hover,
  .p-tree-link:focus-visible,
  .p-tree-group:hover,
  .p-tree-group:focus-visible {
    color: var(--p-fg);
    background: color-mix(in oklab, var(--p-fg) 4.5%, transparent);
  }

  .p-tree-link.is-active {
    color: var(--p-accent-text, var(--p-accent));
    font-weight: 560;
    background: color-mix(in oklab, var(--p-accent) 9%, transparent);
  }

  .p-tree:not(.is-nested) .p-tree-link::before {
    display: none;
  }

  .p-tree-label {
    flex: 1;
    min-width: 0;
    overflow: hidden;
    text-overflow: ellipsis;
    white-space: nowrap;
  }

  .p-tree-static {
    color: var(--p-fg-subtle);
  }

  .p-tree-fallback {
    flex: none;
    width: 5px;
    height: 5px;
    border-radius: 50%;
    background: var(--p-fg-subtle);
    opacity: 0.7;
  }

  .p-tree-toggle {
    display: inline-flex;
    align-items: center;
    justify-content: center;
    flex: none;
    width: 22px;
    height: 22px;
    margin-right: 0.125rem;
    padding: 0;
    border: 0;
    border-radius: var(--p-radius-sm);
    background: transparent;
    color: var(--p-fg-subtle);
    cursor: pointer;
    transition:
      color var(--p-dur) var(--p-ease),
      background-color var(--p-dur) var(--p-ease);
  }

  .p-tree-toggle:hover,
  .p-tree-toggle:focus-visible {
    color: var(--p-fg);
    background: color-mix(in oklab, var(--p-fg) 6%, transparent);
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
      min-height: 2.125rem;
    }

    .p-tree-toggle {
      min-width: 2rem;
    }

    .p-tree-label {
      white-space: normal;
      overflow-wrap: break-word;
    }
  }

  @media (pointer: coarse) {
    .p-tree-toggle {
      position: relative;
    }

    .p-tree-toggle::after {
      content: '';
      position: absolute;
      inset: -6px;
    }
  }
</style>

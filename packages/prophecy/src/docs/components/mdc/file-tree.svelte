<!--
  @component
  Directory tree display accepting either structured TOML `entries` +
  `highlight` props or nested Markdown lists inside its default slot.
-->
<script module lang="ts">
  export interface FileTreeNode {
    readonly name: string
    readonly comment?: string
    readonly highlight?: boolean
    readonly children?: readonly FileTreeEntry[]
  }

  export type FileTreeEntry = string | FileTreeNode

  interface _NormalizedEntry {
    readonly name: string
    readonly comment?: string
    readonly highlight: boolean
    readonly children: readonly FileTreeEntry[]
    readonly isDir: boolean
  }

  function clean_path(value: string): string {
    return value.trim().replace(/\/+$/, '')
  }

  function normalize_entry(entry: FileTreeEntry): _NormalizedEntry {
    if (typeof entry === 'string') {
      const trimmed = entry.trim()

      return {
        name: trimmed,
        highlight: false,
        children: [],
        isDir: trimmed.endsWith('/'),
      }
    }

    const children = entry.children ?? []

    return {
      name: entry.name.trim(),
      comment: entry.comment,
      highlight: Boolean(entry.highlight),
      children,
      isDir: children.length > 0 || entry.name.trim().endsWith('/'),
    }
  }

  function join_path(prefix: string, name: string): string {
    const clean = clean_path(name)

    return prefix ? `${prefix}/${clean}` : clean
  }

  function extract_item_label(li: HTMLElement): string {
    const code = li.querySelector(':scope > code, :scope > p > code')

    if (code?.textContent) return clean_path(code.textContent)
    const firstText = [...li.childNodes].find(
      (node) => node.nodeType === 3 && node.textContent?.trim(),
    )?.textContent

    return clean_path(firstText ?? '')
  }
</script>

<script lang="ts">
  import type { Snippet } from 'svelte'

  import { scrollFade } from '../../../ui'
  import Icon from '../icon.svelte'

  export interface Props {
    readonly title?: string
    readonly entries?: readonly FileTreeEntry[]
    readonly highlight?: readonly string[]
    readonly class?: string
    readonly children?: Snippet
  }

  let {
    title,
    entries,
    highlight = [],
    class: className = '',
    children,
  }: Props = $props()

  let slotEl = $state<HTMLDivElement | undefined>(undefined)

  const highlightSet = $derived(
    new Set(highlight.map((item) => clean_path(item)).filter(Boolean)),
  )

  function is_marked(
    fullPath: string,
    name: string,
    explicit: boolean,
  ): boolean {
    if (explicit) return true

    return highlightSet.has(fullPath) || highlightSet.has(clean_path(name))
  }

  function mark_item(li: HTMLElement, set: ReadonlySet<string>): void {
    const label = extract_item_label(li)

    if (label && set.has(label)) {
      li.dataset.highlighted = 'true'
    } else {
      delete li.dataset.highlighted
    }
  }

  $effect(() => {
    if (!slotEl || highlightSet.size === 0) return

    for (const li of slotEl.querySelectorAll<HTMLElement>('li')) {
      mark_item(li, highlightSet)
    }
  })
</script>

{#snippet render_branch(items: readonly FileTreeEntry[], prefix: string)}
  <ul class="p-ft-list">
    {#each items as rawEntry, idx (`${prefix}:${idx}`)}
      {@const entry = normalize_entry(rawEntry)}
      {@const fullPath = join_path(prefix, entry.name)}
      {@const marked = is_marked(fullPath, entry.name, entry.highlight)}
      <li
        class="p-ft-item"
        class:is-dir={entry.isDir}
        data-highlighted={marked ? 'true' : undefined}
      >
        <div class="p-ft-row">
          <Icon
            name={entry.isDir ? 'folder' : 'file'}
            size={14}
            class="p-ft-icon"
          />
          <span class="p-ft-name">{entry.name}</span>
          {#if entry.comment}
            <span class="p-ft-comment"># {entry.comment}</span>
          {/if}
        </div>
        {#if entry.children.length > 0}
          {@render render_branch(entry.children, fullPath)}
        {/if}
      </li>
    {/each}
  </ul>
{/snippet}

<figure class="p-file-tree {className}">
  {#if title}
    <figcaption class="p-ft-head">{title}</figcaption>
  {/if}
  <div class="p-ft-body" {@attach scrollFade(28)}>
    {#if entries && entries.length > 0}
      {@render render_branch(entries, '')}
    {:else if children}
      <div bind:this={slotEl} class="p-ft-slot">
        {@render children()}
      </div>
    {/if}
  </div>
</figure>

<style>
  .p-file-tree {
    margin: 1.5rem 0;
    border: 1px solid var(--p-border);
    border-radius: var(--p-radius-md);
    background: var(--p-code-bg);
    overflow: hidden;
  }

  .p-ft-head {
    margin: 0;
    padding: 0.75rem 1.125rem;
    border-bottom: 1px solid var(--p-border);
    background: var(--p-code-header);
    font-family: var(--p-font-mono);
    font-size: 0.8125rem;
    font-weight: 500;
    color: var(--p-body);
    overflow: hidden;
    text-overflow: ellipsis;
    white-space: nowrap;
  }

  .p-ft-body {
    padding: 0.75rem 1.125rem;
    overflow-x: auto;
    font-family: var(--p-font-mono);
    font-size: 0.84375rem;
    line-height: 1.6;
  }

  .p-ft-list {
    margin: 0;
    padding: 0;
    list-style: none;
  }

  .p-ft-list .p-ft-list {
    margin-left: 0.45rem;
    padding-left: 0.95rem;
    border-left: 1px solid var(--p-border);
  }

  .p-ft-item {
    margin: 0;
    padding: 0;
  }

  .p-ft-row {
    display: grid;
    grid-template-columns: 0.875rem max-content minmax(0, 1fr);
    align-items: baseline;
    gap: 0 0.55rem;
    padding-block: 0.25rem;
  }

  .p-ft-item[data-highlighted='true'] > .p-ft-row .p-ft-name {
    color: var(--p-accent);
    font-weight: 500;
  }

  .p-ft-item :global(.p-ft-icon) {
    flex: none;
    color: var(--p-fg-muted);
    translate: 0 2px;
  }

  .p-ft-item[data-highlighted='true'] > .p-ft-row :global(.p-ft-icon) {
    color: var(--p-accent);
  }

  .p-ft-item.is-dir > .p-ft-row .p-ft-name {
    font-weight: 500;
  }

  .p-ft-name {
    color: var(--p-fg);
    white-space: nowrap;
  }

  .p-ft-comment {
    margin-left: 0.35rem;
    font-size: var(--p-text-xs);
    color: var(--p-fg-muted);
  }

  @container article (width < 34rem) {
    .p-ft-row {
      grid-template-columns: 0.875rem 1fr;
    }

    .p-ft-comment {
      grid-column: 2;
      margin: 0;
    }
  }

  /* Nested Markdown list slot styling */
  .p-ft-slot :global(ul) {
    margin: 0;
    padding: 0;
    list-style: none;
  }

  .p-ft-slot :global(ul ul) {
    margin-top: 0.15rem;
    margin-left: 0.45rem;
    padding-left: 0.95rem;
    border-left: 1px solid var(--p-border);
  }

  .p-ft-slot :global(li) {
    margin: 0.125rem 0;
    padding: 0.125rem 0.375rem;
    color: var(--p-fg);
  }

  .p-ft-slot :global(li[data-highlighted='true']) {
    color: var(--p-accent);
    font-weight: 500;
  }

  .p-ft-slot :global(li > p) {
    margin: 0;
  }

  .p-ft-slot :global(code) {
    padding: 0;
    background: transparent;
    box-shadow: none;
    font-size: inherit;
    color: inherit;
  }
</style>

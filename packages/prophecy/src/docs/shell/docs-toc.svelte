<!--
  @component
  Table of Contents with `IntersectionObserver` scroll-spy.
  Supports `variant="rail"` (desktop `>= 1280px` sticky right column) and
  `variant="inline"` (tablet/mobile `< 1280px` collapsible disclosure bar).
-->
<script lang="ts">
  import ChevronRight from '@lucide/svelte/icons/chevron-right'

  import type { TocItem } from '#src/docs/markdown.ts'
  import { docsStrings } from '#src/docs/strings.ts'

  interface Props {
    readonly items: readonly TocItem[]
    readonly variant?: 'rail' | 'inline'
    readonly class?: string
  }

  interface FlatTocItem {
    readonly id: string
    readonly text: string
    readonly depth: number
  }

  let { items, variant = 'rail', class: className = '' }: Props = $props()

  function flattenToc(list: readonly TocItem[]): FlatTocItem[] {
    const out: FlatTocItem[] = []

    for (const item of list) {
      out.push({ id: item.id, text: item.text, depth: item.depth })
      if (item.children?.length) out.push(...flattenToc(item.children))
    }

    return out
  }

  const flat = $derived(flattenToc(items))
  let activeId = $state<string>('')
  let detailsEl = $state<HTMLDetailsElement | undefined>(undefined)

  const currentHeading = $derived(
    flat.find((item) => item.id === activeId)?.text,
  )

  function pickTopmostVisible(
    entries: readonly FlatTocItem[],
    visible: ReadonlySet<string>,
  ): string | undefined {
    return entries.find((item) => visible.has(item.id))?.id
  }

  function isPassedHeading(id: string): boolean {
    const el = document.getElementById(id)

    return el !== null && el.getBoundingClientRect().top <= 104
  }

  function pickScrolledHeading(entries: readonly FlatTocItem[]): string {
    let best = entries[0]?.id ?? ''

    for (const item of entries) {
      if (isPassedHeading(item.id)) best = item.id
    }

    return best
  }

  function updateVisibility(
    observerEntries: readonly IntersectionObserverEntry[],
    visible: Set<string>,
  ): void {
    for (const entry of observerEntries) {
      if (entry.isIntersecting) visible.add(entry.target.id)
      else visible.delete(entry.target.id)
    }
  }

  function findHeadingElements(
    entries: readonly FlatTocItem[],
  ): HTMLElement[] {
    return entries
      .map((item) => document.getElementById(item.id))
      .filter((el): el is HTMLElement => el !== null)
  }

  function observeHeadings(
    entries: readonly FlatTocItem[],
    targets: readonly HTMLElement[],
  ): () => void {
    const visible = new Set<string>()
    const observer = new IntersectionObserver(
      (obsEntries) => {
        updateVisibility(obsEntries, visible)
        activeId =
          pickTopmostVisible(entries, visible) ??
          pickScrolledHeading(entries)
      },
      { rootMargin: '-72px 0px -68% 0px', threshold: [0, 1] },
    )

    for (const target of targets) observer.observe(target)
    return () => {
      observer.disconnect()
    }
  }

  function startScrollSpy(
    entries: readonly FlatTocItem[],
  ): (() => void) | undefined {
    if (typeof IntersectionObserver === 'undefined') return undefined
    const targets = findHeadingElements(entries)

    return targets.length > 0
      ? observeHeadings(entries, targets)
      : undefined
  }

  $effect(() => {
    const entries = flat

    if (entries.length === 0 || typeof document === 'undefined') return
    activeId = entries[0]?.id ?? ''
    return startScrollSpy(entries)
  })

  function handleInlineClick(id: string): void {
    activeId = id
    if (detailsEl) detailsEl.open = false
  }
</script>

{#if flat.length > 0}
  {#if variant === 'inline'}
    <details bind:this={detailsEl} class="p-toc-inline {className}">
      <summary class="p-toc-inline-summary">
        <span class="p-toc-inline-left">
          <ChevronRight
            size={14}
            strokeWidth={2}
            class="p-toc-inline-caret"
            aria-hidden="true"
          />
          <span class="p-kicker">{docsStrings.toc.onThisPage()}</span>
        </span>
        {#if currentHeading}
          <span class="p-toc-inline-current">{currentHeading}</span>
        {/if}
      </summary>
      <nav class="p-toc-inline-nav" aria-label={docsStrings.toc.title()}>
        <ul class="p-toc-list">
          {#each flat as item (item.id)}
            {@const isActive = item.id === activeId}
            <li
              class="p-toc-item"
              data-depth={Math.min(4, Math.max(2, item.depth))}
            >
              <a
                href="#{item.id}"
                class="p-toc-link"
                class:is-active={isActive}
                aria-current={isActive ? 'location' : undefined}
                onclick={() => handleInlineClick(item.id)}
              >
                {item.text}
              </a>
            </li>
          {/each}
        </ul>
      </nav>
    </details>
  {:else}
    <aside
      class="p-toc-rail {className}"
      aria-label={docsStrings.toc.title()}
    >
      <div class="p-toc-rail-inner">
        <h2 class="p-toc-heading p-kicker">{docsStrings.toc.title()}</h2>
        <nav aria-label={docsStrings.toc.title()}>
          <ul class="p-toc-list">
            {#each flat as item (item.id)}
              {@const isActive = item.id === activeId}
              <li
                class="p-toc-item"
                data-depth={Math.min(4, Math.max(2, item.depth))}
              >
                <a
                  href="#{item.id}"
                  class="p-toc-link"
                  class:is-active={isActive}
                  aria-current={isActive ? 'location' : undefined}
                  onclick={() => {
                    activeId = item.id
                  }}
                >
                  {item.text}
                </a>
              </li>
            {/each}
          </ul>
        </nav>
      </div>
    </aside>
  {/if}
{/if}

<style>
  .p-toc-rail {
    position: sticky;
    top: var(--p-header-h);
    height: calc(100dvh - var(--p-header-h));
    width: var(--p-toc-w);
    flex: none;
  }

  .p-toc-rail-inner {
    height: 100%;
    overflow-y: auto;
    overscroll-behavior: contain;
    padding: 1.5rem 1rem 2.5rem 0.5rem;
    scrollbar-width: thin;
    scrollbar-color: var(--p-border-strong) transparent;
  }

  .p-toc-heading {
    margin: 0 0 0.75rem;
    padding-left: 0.75rem;
  }

  .p-toc-list {
    margin: 0;
    padding: 0;
    list-style: none;
    border-left: 1px solid var(--p-border);
  }

  .p-toc-item {
    margin: 0;
  }

  .p-toc-link {
    position: relative;
    display: block;
    margin-left: -1px;
    padding: 0.28rem 0 0.28rem 0.75rem;
    border-left: 2px solid transparent;
    color: var(--p-fg-muted);
    font-size: 0.8125rem;
    line-height: 1.4;
    text-decoration: none;
    transition:
      color var(--p-dur) var(--p-ease),
      border-color var(--p-dur) var(--p-ease);
  }

  .p-toc-item[data-depth='3'] .p-toc-link {
    padding-left: 1.35rem;
  }

  .p-toc-item[data-depth='4'] .p-toc-link {
    padding-left: 1.95rem;
    font-size: var(--p-text-xs);
  }

  .p-toc-link:hover,
  .p-toc-link:focus-visible {
    color: var(--p-fg);
  }

  .p-toc-link.is-active {
    border-left-color: var(--p-accent);
    color: var(--p-accent);
    font-weight: 600;
  }

  /* Compact inline disclosure (< 1280px) */
  .p-toc-inline {
    margin-bottom: 1.5rem;
    border: 1px solid var(--p-border);
    border-radius: var(--p-radius-sm);
    background: var(--p-surface);
  }

  .p-toc-inline-summary {
    display: flex;
    align-items: center;
    justify-content: space-between;
    gap: 0.75rem;
    padding: 0.625rem 0.875rem;
    cursor: pointer;
    list-style: none;
    user-select: none;
  }

  .p-toc-inline-summary::-webkit-details-marker {
    display: none;
  }

  .p-toc-inline-left {
    display: inline-flex;
    align-items: center;
    gap: 0.45rem;
    flex: none;
  }

  .p-toc-inline :global(.p-toc-inline-caret) {
    color: var(--p-fg-muted);
    transition: rotate var(--p-dur) var(--p-ease);
  }

  .p-toc-inline[open] :global(.p-toc-inline-caret) {
    rotate: 90deg;
  }

  .p-toc-inline-current {
    min-width: 0;
    overflow: hidden;
    text-overflow: ellipsis;
    white-space: nowrap;
    font-size: var(--p-text-xs);
    color: var(--p-fg-muted);
  }

  .p-toc-inline-nav {
    padding: 0.25rem 0.875rem 0.875rem;
    border-top: 1px solid var(--p-border);
  }
</style>

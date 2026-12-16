<!--
  @component
  Table of Contents with `IntersectionObserver` scroll-spy.
  Supports `variant="rail"` (desktop sticky right column) and
  `variant="inline"` (tablet/mobile collapsible disclosure bar).
-->
<script lang="ts">
  import ChevronRight from '@lucide/svelte/icons/chevron-right'

  import type { TocItem } from '#src/docs/markdown.ts'
  import { docsStrings } from '#src/docs/strings.ts'

  import { scrollReveal } from './helpers.ts'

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
  let listEl = $state<HTMLUListElement>()

  const currentHeading = $derived(
    flat.find((item) => item.id === activeId)?.text,
  )

  $effect(() => {
    const targets = flat
      .map((item) => document.getElementById(item.id))
      .filter((el): el is HTMLElement => el !== null)
    const [first] = targets
    if (!first) return
    const boundary = parseFloat(getComputedStyle(first).scrollMarginTop) + 2
    const sync = () => {
      const bottom = document.documentElement.scrollHeight - innerHeight
      const heading =
        bottom > 0 && scrollY >= bottom - 1
          ? targets.at(-1)
          : targets.findLast(
              (el) => el.getBoundingClientRect().top <= boundary,
            )
      activeId = (heading ?? first).id
    }
    const observer = new IntersectionObserver(sync, {
      rootMargin: `-${boundary}px 0px 0px`,
      threshold: [0, 1],
    })
    for (const target of targets) observer.observe(target)
    document.addEventListener('scrollend', sync)
    return () => {
      observer.disconnect()
      document.removeEventListener('scrollend', sync)
    }
  })

  $effect(() => {
    const list = listEl
    const row =
      list?.children[flat.findIndex((item) => item.id === activeId)]
    if (!list || !row) return

    const align = () => {
      const { top, height } = row.getBoundingClientRect()
      if (!height) return
      const offset = top - list.getBoundingClientRect().top
      list.style.setProperty('--marker-top', `${offset}px`)
      list.style.setProperty('--marker-height', `${height}px`)
    }

    align()
    const observer = new ResizeObserver(align)
    observer.observe(list)
    observer.observe(row)
    return () => observer.disconnect()
  })

  function select(id: string): void {
    activeId = id
    if (detailsEl) detailsEl.open = false
  }
</script>

{#snippet links()}
  <ul class="p-toc-list" bind:this={listEl}>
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
          onclick={() => select(item.id)}
        >
          {item.text}
        </a>
      </li>
    {/each}
  </ul>
{/snippet}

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
        {@render links()}
      </nav>
    </details>
  {:else}
    <aside
      class="p-toc-rail {className}"
      aria-label={docsStrings.toc.title()}
    >
      <div class="p-toc-rail-inner" use:scrollReveal>
        <h2 class="p-toc-heading p-kicker">{docsStrings.toc.title()}</h2>
        <nav aria-label={docsStrings.toc.title()}>
          {@render links()}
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
    margin-right: max(0.375rem, calc(var(--p-gutter) - 1rem));
    overflow-y: auto;
    overscroll-behavior: contain;
    padding: var(--p-inset) 1.25rem 2.5rem 0.625rem;
    scrollbar-width: thin;
    scrollbar-color: transparent transparent;
  }

  .p-toc-rail-inner:global([data-scrolling='true']) {
    scrollbar-color: color-mix(in oklab, var(--p-fg) 22%, transparent)
      transparent;
  }

  .p-toc-rail-inner::-webkit-scrollbar {
    width: 5px;
    background: transparent;
  }

  .p-toc-rail-inner::-webkit-scrollbar-track {
    background: transparent;
  }

  .p-toc-rail-inner::-webkit-scrollbar-thumb {
    border-radius: 999px;
    background: transparent;
  }

  .p-toc-rail-inner:global(
      [data-scrolling='true']
    )::-webkit-scrollbar-thumb {
    background: color-mix(in oklab, var(--p-fg) 22%, transparent);
  }

  .p-toc-rail-inner:global(
      [data-scrolling='true']
    )::-webkit-scrollbar-thumb:hover {
    background: color-mix(in oklab, var(--p-fg) 38%, transparent);
  }

  .p-toc-heading {
    margin: 0 0 0.625rem;
    font-size: var(--p-text-sm);
  }

  .p-toc-list {
    position: relative;
    margin: 0;
    padding: 0;
    list-style: none;
    border-left: 1px solid var(--p-border);
  }

  .p-toc-list::before {
    content: '';
    position: absolute;
    inset: 0 auto auto -1px;
    width: 2px;
    height: var(--marker-height, 0px);
    transform: translateY(var(--marker-top, 0px));
    background: var(--p-accent);
    transition:
      transform var(--p-dur-slow) var(--p-ease),
      height var(--p-dur-slow) var(--p-ease);
  }

  .p-toc-item {
    margin: 0;
  }

  .p-toc-link {
    display: block;
    padding: 0.45rem 0 0.45rem 0.875rem;
    overflow-wrap: anywhere;
    color: var(--p-fg-muted);
    font-size: 0.84375rem;
    font-weight: 450;
    line-height: 1.5;
    text-decoration: none;
    transition: color var(--p-dur) var(--p-ease);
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
    color: var(--p-accent);
  }

  .p-toc-inline {
    margin-bottom: 1rem;
    border-bottom: 1px solid var(--p-border-strong);
  }

  .p-toc-inline-summary {
    display: flex;
    align-items: center;
    justify-content: space-between;
    gap: 0.75rem;
    padding: 0.375rem 0 0.875rem;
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
    color: var(--p-accent);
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

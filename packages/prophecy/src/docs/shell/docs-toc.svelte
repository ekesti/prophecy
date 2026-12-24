<!--
  @component
  Table of Contents with `IntersectionObserver` scroll-spy.
  Supports `variant="rail"` (desktop sticky right column) and
  `variant="inline"` (tablet/mobile collapsible disclosure bar).
-->
<script lang="ts">
  import ChevronRight from '@lucide/svelte/icons/chevron-right'
  import { prefersReducedMotion } from 'svelte/motion'

  import type { ProphecySlots } from '../../plugin'
  import type { TocItem } from '../markdown'
  import { docsStrings } from '../strings'
  import { resolveSlotComponent, scrollReveal } from './helpers'
  import { isModifiedClick, scrollToHeading } from './scroll-activity'

  export interface Props {
    readonly items: readonly TocItem[]
    readonly variant?: 'rail' | 'inline'
    readonly observe?: boolean
    readonly slots?: ProphecySlots
    readonly class?: string
  }

  interface _FlatTocItem {
    readonly id: string
    readonly text: string
    readonly depth: number
  }

  let {
    items,
    variant = 'rail',
    observe = true,
    slots,
    class: className = '',
  }: Props = $props()

  const uid = $props.id()
  const headingId = `${uid}-toc-heading`
  const AsideTopSlot = $derived(resolveSlotComponent(slots, 'asideTop'))
  const AsideBottomSlot = $derived(
    resolveSlotComponent(slots, 'asideBottom'),
  )

  function flatten_toc(list: readonly TocItem[]): _FlatTocItem[] {
    const out: _FlatTocItem[] = []

    for (const item of list) {
      out.push({ id: item.id, text: item.text, depth: item.depth })
      if (item.children?.length) out.push(...flatten_toc(item.children))
    }

    return out
  }

  const flat = $derived(flatten_toc(items))
  let activeId = $state<string>('')
  let lockedUntil = 0
  let detailsEl = $state<HTMLDetailsElement | undefined>(undefined)
  let railEl = $state<HTMLDivElement>()
  let listEl = $state<HTMLUListElement>()

  function compute_toc_scroll_top(
    container: HTMLElement,
    row: Element,
  ): number | undefined {
    const maxScroll = container.scrollHeight - container.clientHeight

    if (maxScroll <= 1) return undefined
    const inset = Math.min(72, Math.round(container.clientHeight * 0.2))
    const containerRect = container.getBoundingClientRect()
    const rowRect = row.getBoundingClientRect()
    const topGap = rowRect.top - containerRect.top
    const bottomGap = containerRect.bottom - rowRect.bottom

    if (topGap < inset) {
      return Math.max(0, container.scrollTop + topGap - inset)
    }
    if (bottomGap < inset) {
      return Math.min(maxScroll, container.scrollTop + inset - bottomGap)
    }
    return undefined
  }

  function keep_active_visible(container: HTMLElement, row: Element): void {
    const nextTop = compute_toc_scroll_top(container, row)

    if (nextTop === undefined) return
    if (Math.abs(nextTop - container.scrollTop) < 1) return
    container.scrollTo({
      top: nextTop,
      behavior: prefersReducedMotion.current ? 'instant' : 'smooth',
    })
  }

  const currentHeading = $derived(
    flat.find((item) => item.id === activeId)?.text,
  )

  $effect(() => {
    if (!observe) return
    const targets = flat
      .map((item) => document.getElementById(item.id))
      .filter((el): el is HTMLElement => el !== null)
    const [first] = targets
    if (!first) return
    const boundary = parseFloat(getComputedStyle(first).scrollMarginTop) + 2
    const sync = () => {
      if (Date.now() < lockedUntil) return
      const bottom = document.documentElement.scrollHeight - innerHeight
      const heading =
        bottom > 0 && scrollY >= bottom - 1
          ? targets.at(-1)
          : targets.findLast(
              (el) => el.getBoundingClientRect().top <= boundary,
            )
      activeId = (heading ?? first).id
    }
    const on_scroll_end = () => {
      lockedUntil = 0
      sync()
    }
    const observer = new IntersectionObserver(sync, {
      rootMargin: `-${boundary}px 0px 0px`,
      threshold: [0, 1],
    })
    for (const target of targets) observer.observe(target)
    sync()
    document.addEventListener('scrollend', on_scroll_end)
    return () => {
      observer.disconnect()
      document.removeEventListener('scrollend', on_scroll_end)
    }
  })

  function observe_active_marker(
    list: HTMLUListElement,
    row: Element,
  ): () => void {
    const align = () => {
      const { top, height } = row.getBoundingClientRect()
      if (!height) return
      const offset = top - list.getBoundingClientRect().top
      list.style.setProperty('--marker-top', `${offset}px`)
      list.style.setProperty('--marker-height', `${height}px`)
    }

    align()
    if (railEl) keep_active_visible(railEl, row)
    const observer = new ResizeObserver(align)
    observer.observe(list)
    observer.observe(row)
    return () => observer.disconnect()
  }

  $effect(() => {
    if (!observe || !listEl) return
    const row =
      listEl.children[flat.findIndex((item) => item.id === activeId)]

    return row ? observe_active_marker(listEl, row) : undefined
  })

  function select(event: MouseEvent, id: string): void {
    activeId = id
    if (detailsEl) detailsEl.open = false
    if (isModifiedClick(event)) return
    if (!scrollToHeading(id)) return
    event.preventDefault()
    lockedUntil = Date.now() + 700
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
          onclick={(event) => select(event, item.id)}
        >
          {item.text}
        </a>
      </li>
    {/each}
  </ul>
{/snippet}

{#if
  flat.length > 0 ||
  (variant === 'rail' && (AsideTopSlot || AsideBottomSlot))
}
  {#if variant === 'inline'}
    {#if flat.length > 0}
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
        <div class="p-toc-inline-nav">
          {@render links()}
        </div>
      </details>
    {/if}
  {:else}
    <aside
      class="p-toc-rail p-pane is-end {className}"
      aria-labelledby={flat.length > 0 ? headingId : undefined}
      aria-label={flat.length > 0 ? undefined : docsStrings.toc.title()}
    >
      {#if flat.length > 0}
        <div class="p-toc-rail-head">
          <h2 id={headingId} class="p-toc-heading p-kicker">
            {docsStrings.toc.title()}
          </h2>
          <div class="p-toc-progress" aria-hidden="true"></div>
        </div>
      {/if}
      <div
        class="p-toc-rail-inner p-thin-scroll"
        bind:this={railEl}
        use:scrollReveal
      >
        {#if AsideTopSlot}
          <div class="p-toc-slot">
            <AsideTopSlot />
          </div>
        {/if}
        {#if flat.length > 0}
          {@render links()}
        {/if}
        {#if AsideBottomSlot}
          <div class="p-toc-slot">
            <AsideBottomSlot />
          </div>
        {/if}
      </div>
    </aside>
  {/if}
{/if}

<style>
  .p-toc-rail-head {
    flex: none;
    padding: 1rem 1rem 0.875rem;
  }

  .p-toc-rail-inner {
    flex: 1;
    min-height: 0;
    overflow-y: auto;
    overscroll-behavior: contain;
    padding: 0 1rem 1.25rem;
  }

  /* How far through the page the reader is, filled by the scroll alone. */
  .p-toc-progress {
    height: 2px;
    margin: 0;
    border-radius: 1px;
    background: var(--p-border);
    overflow: hidden;
  }

  .p-toc-progress::after {
    content: '';
    display: block;
    height: 100%;
    background: var(--p-accent);
    transform-origin: left;
    scale: 0 1;
  }

  @media (prefers-reduced-motion: no-preference) {
    @supports (animation-timeline: scroll()) {
      .p-toc-progress::after {
        animation: p-toc-read linear both;
        animation-timeline: scroll(root block);
      }
    }
  }

  @supports not (animation-timeline: scroll()) {
    .p-toc-progress {
      display: none;
    }
  }

  @keyframes p-toc-read {
    to {
      scale: 1 1;
    }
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
    white-space: nowrap;
  }

  .p-toc-inline :global(.p-toc-inline-caret) {
    color: var(--p-accent);
    transition: rotate var(--p-dur) var(--p-ease);
  }

  .p-toc-inline[open] :global(.p-toc-inline-caret) {
    rotate: 90deg;
  }

  .p-toc-inline-current {
    flex: 0 1 auto;
    min-width: 0;
    max-width: 58%;
    overflow: hidden;
    text-overflow: ellipsis;
    text-align: right;
    white-space: nowrap;
    font-size: var(--p-text-xs);
    color: var(--p-fg-muted);
  }

  .p-toc-inline-nav {
    padding: 0.25rem 0.875rem 0.875rem;
    border-top: 1px solid var(--p-border);
  }
</style>

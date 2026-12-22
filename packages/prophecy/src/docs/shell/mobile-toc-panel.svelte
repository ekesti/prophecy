<!--
  @component
  Compact table-of-contents panel rendered inside the floating mobile rail,
  with live scroll-spy, depth indentation, accent indicator dashes, and a
  scroll-driven reading progress bar.
-->
<script lang="ts">
  import { prefersReducedMotion } from 'svelte/motion'

  import type { TocItem } from '../markdown'
  import { docsStrings } from '../strings'
  import {
    flattenToc,
    isModifiedClick,
    MOBILE_RAIL_QUERY,
    observeActiveHeading,
    scrollToHeading,
  } from './scroll-activity'

  export interface Props {
    readonly items: readonly TocItem[]
    readonly active?: boolean
    readonly onClose: () => void
  }

  let { items, active = false, onClose }: Props = $props()

  const entries = $derived(flattenToc(items))
  let activeId = $state('')
  let listEl = $state<HTMLOListElement | undefined>(undefined)

  function heading_indent(depth: number): string {
    return `${Math.max(0, depth - 2) * 0.625}rem`
  }

  function select_heading(event: MouseEvent, id: string): void {
    activeId = id
    onClose()
    if (isModifiedClick(event)) return
    if (scrollToHeading(id)) event.preventDefault()
  }

  function observe_active_marker(
    list: HTMLOListElement,
    row: Element,
  ): () => void {
    const align = (): void => {
      const { top, height } = row.getBoundingClientRect()
      if (!height) return
      const offset = top - list.getBoundingClientRect().top + list.scrollTop
      list.style.setProperty('--p-marker-top', `${offset}px`)
      list.style.setProperty('--p-marker-height', `${height}px`)
    }

    align()
    const observer = new ResizeObserver(align)
    observer.observe(list)
    observer.observe(row)
    return () => observer.disconnect()
  }

  $effect(() => {
    if (!listEl || !activeId) return
    const idx = entries.findIndex((entry) => entry.id === activeId)
    const row = idx >= 0 ? listEl.children[idx] : undefined

    return row ? observe_active_marker(listEl, row) : undefined
  })

  $effect(() => {
    const currentEntries = entries

    if (typeof window === 'undefined' || currentEntries.length === 0) return
    const media = window.matchMedia(MOBILE_RAIL_QUERY)
    let cleanup: (() => void) | undefined

    const sync = (): void => {
      cleanup?.()
      activeId = currentEntries[0]?.id ?? ''
      cleanup = media.matches
        ? observeActiveHeading(currentEntries, (id) => {
            activeId = id
          })
        : undefined
    }

    media.addEventListener('change', sync)
    sync()
    return () => {
      cleanup?.()
      media.removeEventListener('change', sync)
    }
  })

  function scroll_row_into_view(row: Element | undefined): void {
    if (!(row instanceof HTMLElement)) return
    row.scrollIntoView({
      block: 'nearest',
      behavior: prefersReducedMotion.current ? 'instant' : 'smooth',
    })
  }

  $effect(() => {
    if (!active || !listEl || !activeId) return
    const idx = entries.findIndex((entry) => entry.id === activeId)

    scroll_row_into_view(idx >= 0 ? listEl.children[idx] : undefined)
  })
</script>

<nav class="p-mrail-toc" aria-label={docsStrings.toc.onThisPage()}>
  <div class="p-mrail-toc-head">
    <p class="p-mrail-kicker">{docsStrings.toc.onThisPage()}</p>
    <div class="p-mrail-toc-progress" aria-hidden="true"></div>
  </div>
  <ol bind:this={listEl} class="p-mrail-toc-list p-thin-scroll">
    {#each entries as entry (entry.id)}
      {@const isCurrent = entry.id === activeId}
      <li
        class:is-current={isCurrent}
        style:--p-toc-indent={heading_indent(entry.depth)}
      >
        <a
          href="#{entry.id}"
          class="p-mrail-toc-link"
          aria-current={isCurrent ? 'location' : undefined}
          onclick={(event) => select_heading(event, entry.id)}
        >
          <span class="p-mrail-toc-marker" aria-hidden="true"></span>
          <span class="p-mrail-toc-label">{entry.text}</span>
        </a>
      </li>
    {/each}
  </ol>
</nav>

<style>
  .p-mrail-toc {
    display: grid;
    min-width: 0;
    gap: 0.5rem;
  }

  .p-mrail-toc-head {
    display: grid;
    gap: 0.45rem;
  }

  .p-mrail-kicker {
    margin: 0;
    color: var(--p-fg-subtle);
    font-size: 0.625rem;
    font-weight: 600;
    letter-spacing: 0.08em;
    line-height: 1;
    text-transform: uppercase;
  }

  .p-mrail-toc-progress {
    height: 2px;
    background: var(--p-border);
    overflow: hidden;
  }

  .p-mrail-toc-progress::after {
    content: '';
    display: block;
    height: 100%;
    background: var(--p-fg);
    transform-origin: left;
    scale: 0 1;
  }

  @media (prefers-reduced-motion: no-preference) {
    @supports (animation-timeline: scroll()) {
      .p-mrail-toc-progress::after {
        animation: p-mrail-read linear both;
        animation-timeline: scroll(root block);
      }
    }
  }

  @supports not (animation-timeline: scroll()) {
    .p-mrail-toc-progress {
      display: none;
    }
  }

  @keyframes p-mrail-read {
    to {
      scale: 1 1;
    }
  }

  .p-mrail-toc-list {
    position: relative;
    display: grid;
    max-height: min(42svh, 18rem);
    margin: 0;
    padding: 0;
    overflow-y: auto;
    overscroll-behavior: contain;
    list-style: none;
    border-left: 1px solid var(--p-border);
    font-variant-numeric: tabular-nums;
  }

  .p-mrail-toc-list::before {
    content: '';
    position: absolute;
    inset: 0 auto auto -1px;
    width: 2px;
    height: var(--p-marker-height, 0px);
    background: var(--p-accent);
    transform: translateY(var(--p-marker-top, 0px));
    transition:
      transform var(--p-dur-slow) var(--p-ease),
      height var(--p-dur-slow) var(--p-ease);
    pointer-events: none;
  }

  .p-mrail-toc-list li {
    min-width: 0;
  }

  .p-mrail-toc-link {
    position: relative;
    display: flex;
    min-width: 0;
    min-height: 2.125rem;
    padding-inline: calc(var(--p-toc-indent, 0rem) + 0.625rem) 0.25rem;
    align-items: center;
    gap: 0.625rem;
    color: var(--p-fg-muted);
    font-size: 0.8125rem;
    font-weight: 450;
    line-height: 1.3;
    text-decoration: none;
    transition:
      color 128ms cubic-bezier(0.16, 1, 0.3, 1),
      background-color 128ms cubic-bezier(0.16, 1, 0.3, 1);
  }

  .p-mrail-toc-marker {
    flex: none;
    width: 0.375rem;
    height: 2px;
    background: var(--p-border-strong);
    transition: background-color 128ms cubic-bezier(0.16, 1, 0.3, 1);
  }

  .p-mrail-toc-label {
    min-width: 0;
    flex: 1;
    overflow: hidden;
    white-space: nowrap;
    text-overflow: clip;
    -webkit-mask-image: linear-gradient(
      to right,
      #000 calc(100% - 1.5rem),
      transparent
    );
    mask-image: linear-gradient(
      to right,
      #000 calc(100% - 1.5rem),
      transparent
    );
  }

  li.is-current .p-mrail-toc-link {
    color: var(--p-fg);
  }

  li.is-current .p-mrail-toc-marker {
    background: var(--p-fg);
  }

  .p-mrail-toc-link:is(:hover, :focus-visible) {
    color: var(--p-fg);
    background-color: color-mix(in oklab, var(--p-fg) 5%, transparent);
  }

  .p-mrail-toc-link:is(:hover, :focus-visible) .p-mrail-toc-marker {
    background: var(--p-fg);
  }

  .p-mrail-toc-link:focus-visible {
    outline: 2px solid var(--p-focus-ring);
    outline-offset: 0.125rem;
  }

  @media (prefers-reduced-motion: reduce) {
    .p-mrail-toc-list::before,
    .p-mrail-toc-link,
    .p-mrail-toc-marker {
      transition: none;
    }
  }
</style>

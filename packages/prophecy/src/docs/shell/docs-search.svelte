<!--
  @component
  Keyboard-first documentation search modal (`/` and `Cmd/Ctrl+K`).
  Lazily fetches the per-locale search index on first open and caches it
  per locale in memory.
-->
<script lang="ts">
  import CornerDownLeft from '@lucide/svelte/icons/corner-down-left'
  import Hash from '@lucide/svelte/icons/hash'
  import Search from '@lucide/svelte/icons/search'
  import X from '@lucide/svelte/icons/x'
  import { tick } from 'svelte'

  import { KbdChip } from '../../ui'
  import {
    createFocusRestorer,
    lockBodyScroll,
    trapFocus,
  } from '../../ui/focus-trap'
  import { search_docs as searchDocs } from '../search-client'
  import type { SearchIndex } from '../search-client'
  import { docsStrings } from '../strings'
  import { isEditableTarget, sliceSnippetSegments } from './helpers'
  import { reveal } from './motion'

  export type SearchLoader = (locale: string) => Promise<SearchIndex>

  export interface CollectionOption {
    readonly id: string
    readonly title: string
  }

  interface _HotModuleLike {
    readonly dispose?: (cb: () => void) => void
    readonly on?: (event: string, cb: () => void) => void
  }

  const indexCache = new Map<string, SearchIndex>()
  const { hot } = import.meta as { readonly hot?: _HotModuleLike }

  if (hot) {
    hot.dispose?.(() => {
      indexCache.clear()
    })
    hot.on?.('vite:beforeUpdate', () => {
      indexCache.clear()
    })
  }

  function add_collection(
    seen: Set<string>,
    out: CollectionOption[],
    id: string | undefined,
    title: string | undefined,
  ): void {
    if (!id || seen.has(id)) return
    seen.add(id)
    out.push({ id, title: title ?? id })
  }

  function extract_collections(
    input: SearchIndex | undefined,
  ): readonly CollectionOption[] {
    if (!input) return []
    const seen = new Set<string>()
    const out: CollectionOption[] = []

    for (const record of input.records) {
      add_collection(seen, out, record.collection, record.collectionTitle)
    }
    return out
  }

  export interface Props {
    open?: boolean
    readonly locale: string
    readonly loadIndex?: SearchLoader
    readonly onClose?: () => void
  }

  let {
    open = $bindable(false),
    locale,
    loadIndex,
    onClose,
  }: Props = $props()

  const uid = $props.id()
  const listboxId = `${uid}-listbox`
  const focusRestorer = createFocusRestorer()

  let query = $state('')
  let activeIndex = $state(0)
  let loading = $state(false)
  let loadError = $state(false)
  let searchData = $state<SearchIndex | undefined>(undefined)
  let selectedCollection = $state<string | undefined>(undefined)
  let dialogEl = $state<HTMLDivElement | undefined>(undefined)
  let inputEl = $state<HTMLInputElement | undefined>(undefined)
  let listEl = $state<HTMLUListElement | undefined>(undefined)

  const trimmed = $derived(query.trim())
  const collections = $derived(extract_collections(searchData))
  const hasRecords = $derived((searchData?.records.length ?? 0) > 0)
  const hits = $derived(
    trimmed && searchData
      ? searchDocs(
          searchData,
          trimmed,
          selectedCollection
            ? { collection: selectedCollection }
            : undefined,
        )
      : [],
  )
  const activeOptionId = $derived(
    hits.length > 0 ? `${uid}-opt-${activeIndex}` : undefined,
  )
  function query_status_text(term: string, count: number): string {
    if (!term) return ''
    if (count === 0) return docsStrings.search.noResults({ query: term })
    return docsStrings.search.resultsCount({ count: String(count) })
  }

  const liveStatus = $derived.by(() => {
    if (loadError) return docsStrings.search.loadError()
    if (loading && !hasRecords) return docsStrings.search.loading()
    return query_status_text(trimmed, hits.length)
  })

  function close(): void {
    open = false
    onClose?.()
  }

  function open_modal(): void {
    open = true
  }

  async function fetch_index(
    loader: SearchLoader,
    targetLocale: string,
  ): Promise<void> {
    loading = true
    loadError = false
    try {
      const loaded = await loader(targetLocale)

      indexCache.set(targetLocale, loaded)
      searchData = loaded
    } catch {
      loadError = true
    } finally {
      loading = false
    }
  }

  async function ensure_index(
    targetLocale: string,
    force = false,
  ): Promise<void> {
    const cached = force ? undefined : indexCache.get(targetLocale)

    if (cached) {
      searchData = cached
      loadError = false
      return
    }
    if (loadIndex) await fetch_index(loadIndex, targetLocale)
  }

  function scroll_active_into_view(): void {
    const el = listEl?.querySelector<HTMLElement>(
      `a[data-hit-index="${activeIndex}"]`,
    )

    el?.scrollIntoView({ block: 'nearest' })
  }

  function set_active_index(next: number): void {
    if (hits.length === 0) return
    activeIndex = (next + hits.length) % hits.length
    scroll_active_into_view()
  }

  function activate_current(): void {
    const link = listEl?.querySelector<HTMLAnchorElement>(
      `a[data-hit-index="${activeIndex}"]`,
    )

    if (!link) return
    link.click()
    close()
  }

  function is_palette_shortcut(event: KeyboardEvent): boolean {
    return (
      (event.metaKey || event.ctrlKey) && event.key.toLowerCase() === 'k'
    )
  }

  function is_slash_shortcut(event: KeyboardEvent): boolean {
    return (
      event.key === '/' &&
      !event.metaKey &&
      !event.ctrlKey &&
      !event.altKey &&
      !isEditableTarget(event.target)
    )
  }

  function toggle_modal(): void {
    if (open) close()
    else open_modal()
  }

  function handle_closed_keydown(event: KeyboardEvent): void {
    if (!is_slash_shortcut(event)) return
    event.preventDefault()
    open_modal()
  }

  function handle_open_keydown(event: KeyboardEvent): void {
    if (event.key === 'Escape') {
      event.preventDefault()
      close()
      return
    }
    if (event.key === 'Tab' && dialogEl) trapFocus(dialogEl, event)
  }

  function handle_window_keydown(event: KeyboardEvent): void {
    if (is_palette_shortcut(event)) {
      event.preventDefault()
      toggle_modal()
      return
    }
    if (open) handle_open_keydown(event)
    else handle_closed_keydown(event)
  }

  function resolve_input_move(key: string): number | undefined {
    if (key === 'ArrowDown') return activeIndex + 1
    if (key === 'ArrowUp') return activeIndex - 1
    if (key === 'Home') return 0
    if (key === 'End') return hits.length - 1
    return undefined
  }

  function handle_input_keydown(event: KeyboardEvent): void {
    if (event.key === 'Enter') {
      event.preventDefault()
      activate_current()
      return
    }
    if (hits.length === 0) return
    const next = resolve_input_move(event.key)

    if (next === undefined) return
    event.preventDefault()
    set_active_index(next)
  }

  $effect(() => {
    if (!open) return
    focusRestorer.capture()
    const releaseScroll = lockBodyScroll()
    const currentLocale = locale

    void ensure_index(currentLocale)
    void tick().then(() => {
      inputEl?.focus()
      inputEl?.select()
    })
    return () => {
      releaseScroll()
      focusRestorer.restore()
    }
  })

  $effect(() => {
    void locale
    selectedCollection = undefined
  })

  $effect(() => {
    void trimmed
    void selectedCollection
    activeIndex = 0
  })
</script>

<svelte:window onkeydown={handle_window_keydown} />

{#if open}
  <div class="p-search-backdrop">
    <div
      class="p-search-scrim"
      transition:reveal={'scrim'}
      aria-hidden="true"
      onclick={close}
    ></div>

    <div
      bind:this={dialogEl}
      class="p-search-dialog"
      transition:reveal={'search'}
      role="dialog"
      aria-modal="true"
      aria-label={docsStrings.search.button()}
    >
      <div class="p-sr-only" role="status" aria-live="polite">
        {liveStatus}
      </div>

      <div class="p-search-bar">
        <Search
          size={16}
          strokeWidth={2}
          class="p-search-icon"
          aria-hidden="true"
        />
        <input
          bind:this={inputEl}
          bind:value={query}
          type="search"
          role="combobox"
          aria-autocomplete="list"
          aria-expanded={hits.length > 0}
          aria-controls={listboxId}
          aria-activedescendant={activeOptionId}
          class="p-search-input"
          placeholder={docsStrings.search.placeholder()}
          aria-label={docsStrings.search.placeholder()}
          autocomplete="off"
          spellcheck="false"
          onkeydown={handle_input_keydown}
        />
        {#if query}
          <button
            type="button"
            class="p-search-clear"
            aria-label={docsStrings.search.clear()}
            onclick={() => {
              query = ''
              inputEl?.focus()
            }}
          >
            <X size={14} strokeWidth={2} aria-hidden="true" />
          </button>
        {/if}
        <button
          type="button"
          class="p-search-esc"
          aria-label={docsStrings.search.close()}
          onclick={close}
        >
          <KbdChip value="ESC" />
        </button>
      </div>

      {#if collections.length > 1}
        <div
          class="p-search-filters"
          role="group"
          aria-label={docsStrings.nav.collections()}
        >
          <button
            type="button"
            class="p-search-filter"
            class:is-active={selectedCollection === undefined}
            aria-pressed={selectedCollection === undefined}
            onclick={() => {
              selectedCollection = undefined
            }}
          >
            {docsStrings.search.allCollections()}
          </button>
          {#each collections as item (item.id)}
            <button
              type="button"
              class="p-search-filter"
              class:is-active={selectedCollection === item.id}
              aria-pressed={selectedCollection === item.id}
              onclick={() => {
                selectedCollection = item.id
              }}
            >
              {item.title}
            </button>
          {/each}
        </div>
      {/if}

      <div class="p-search-body p-thin-scroll">
        {#if loadError}
          <div class="p-search-error">
            <p class="p-search-state">{docsStrings.search.loadError()}</p>
            <button
              type="button"
              class="p-search-retry"
              onclick={() => {
                void ensure_index(locale, true)
              }}
            >
              {docsStrings.search.retry()}
            </button>
          </div>
        {:else if loading && !hasRecords}
          <p class="p-search-state">{docsStrings.search.loading()}</p>
        {:else if !trimmed}
          <p class="p-search-state">{docsStrings.search.empty()}</p>
        {:else if hits.length === 0}
          <p class="p-search-state">
            {docsStrings.search.noResults({ query: trimmed })}
          </p>
        {:else}
          <ul
            bind:this={listEl}
            id={listboxId}
            class="p-search-list"
            role="listbox"
            aria-label={docsStrings.search.button()}
          >
            {#each hits as hit, index (`${hit.href}-${index}`)}
              {@const selected = index === activeIndex}
              {@const segments = sliceSnippetSegments(
                hit.snippet,
                hit.matches,
              )}
              <li
                class="p-search-hit"
                class:is-selected={selected}
                role="none"
                onmouseenter={() => {
                  activeIndex = index
                }}
              >
                <a
                  id={`${uid}-opt-${index}`}
                  href={hit.href}
                  role="option"
                  aria-selected={selected}
                  data-hit-index={index}
                  class="p-search-link"
                  onclick={close}
                >
                  {#if hit.breadcrumbs.length > 0}
                    <span class="p-search-crumbs">
                      {hit.breadcrumbs.join(' / ')}
                    </span>
                  {/if}
                  <span class="p-search-title-row">
                    <span class="p-search-title">{hit.title}</span>
                    {#if hit.heading}
                      <span class="p-search-heading">
                        <Hash
                          size={12}
                          strokeWidth={2}
                          class="p-search-heading-icon"
                          aria-hidden="true"
                        />
                        <span class="p-search-heading-text">
                          {hit.heading}
                        </span>
                      </span>
                    {/if}
                  </span>
                  {#if segments.length > 0}
                    <span class="p-search-snippet">
                      {#each
                        segments as segment, segIndex (`${segIndex}-${segment.mark}`)
                      }
                        {#if segment.mark}
                          <mark>{segment.text}</mark>
                        {:else}
                          {segment.text}
                        {/if}
                      {/each}
                    </span>
                  {/if}
                </a>
                {#if selected}
                  <CornerDownLeft
                    size={14}
                    strokeWidth={2}
                    class="p-search-enter"
                    aria-hidden="true"
                  />
                {/if}
              </li>
            {/each}
          </ul>
        {/if}
      </div>

      <footer class="p-search-foot">
        <span class="p-search-hint">
          <KbdChip value="↑" />
          <KbdChip value="↓" />
          <span>{docsStrings.search.navigate()}</span>
        </span>
        <span class="p-search-hint">
          <KbdChip value="↵" />
          <span>{docsStrings.search.select()}</span>
        </span>
        <span class="p-search-hint">
          <KbdChip value="ESC" />
          <span>{docsStrings.search.close()}</span>
        </span>
      </footer>
    </div>
  </div>
{/if}

<style>
  .p-search-backdrop {
    position: fixed;
    inset: 0;
    z-index: 100;
    display: flex;
    align-items: flex-start;
    justify-content: center;
    padding: min(11vh, 6rem) 1rem 1.5rem;
  }

  .p-search-scrim {
    position: fixed;
    inset: 0;
    border: 0;
    padding: 0;
    background: var(--p-scrim);
    backdrop-filter: blur(3px);
    cursor: default;
  }

  /* Theme-matched surface keycap badges inside the search modal. */
  .p-search-dialog {
    --p-kbd-bg: var(--p-surface-2);
    --p-kbd-fg: var(--p-fg-muted);
    --p-kbd-ring: var(--p-border-strong);
    position: relative;
    z-index: 1;
    display: flex;
    flex-direction: column;
    width: min(620px, 100%);
    max-height: min(76dvh, 580px);
    border: 1px solid var(--p-border);
    box-shadow: var(--p-elevation);
    border-radius: 14px;
    background: var(--p-bg);
    color: var(--p-fg);
    overflow: hidden;
  }

  .p-search-bar {
    display: flex;
    align-items: center;
    gap: 0.625rem;
    padding: 0.875rem 1rem;
    border-bottom: 1px solid var(--p-border);
  }

  .p-search-bar :global(.p-search-icon) {
    flex: none;
    color: var(--p-fg-subtle);
  }

  .p-search-input {
    flex: 1;
    min-width: 0;
    border: 0;
    background: transparent;
    color: var(--p-fg);
    font-family: var(--p-font-sans);
    font-size: 1.0625rem;
    font-weight: 450;
    line-height: 1.4;
    outline: none;
  }

  .p-search-bar .p-search-input:focus-visible {
    outline: none;
  }

  .p-search-input::placeholder {
    color: var(--p-fg-subtle);
  }

  .p-search-input::-webkit-search-cancel-button {
    display: none;
  }

  .p-search-clear {
    position: relative;
    display: inline-flex;
    align-items: center;
    justify-content: center;
    flex: none;
    width: 24px;
    height: 24px;
    padding: 0;
    border: 0;
    border-radius: 6px;
    background: transparent;
    color: var(--p-fg-muted);
    cursor: pointer;
  }

  @media (pointer: coarse) {
    .p-search-clear::after {
      content: '';
      position: absolute;
      inset: -10px;
    }

    .p-search-filter::after {
      content: '';
      position: absolute;
      inset: -8px -2px;
    }
  }

  .p-search-clear:hover {
    background: var(--p-key-bg);
    color: var(--p-fg);
  }

  .p-search-esc {
    display: inline-flex;
    flex: none;
    padding: 0;
    border: 0;
    border-radius: var(--p-kbd-radius);
    background: transparent;
    cursor: pointer;
  }

  .p-search-esc:hover :global(.p-kbd),
  .p-search-esc:focus-visible :global(.p-kbd) {
    --p-kbd-bg: var(--p-accent-soft);
    --p-kbd-fg: var(--p-accent-text, var(--p-accent));
    --p-kbd-ring: var(--p-accent);
  }

  .p-search-filters {
    display: flex;
    flex-wrap: wrap;
    align-items: center;
    gap: 0.375rem;
    padding: 0.5rem 1rem;
    border-bottom: 1px solid var(--p-border);
    background: var(--p-surface);
  }

  @media (width < 40rem) {
    .p-search-filters {
      flex-wrap: nowrap;
      overflow-x: auto;
      overscroll-behavior-x: contain;
      scrollbar-width: none;
    }

    .p-search-filters::-webkit-scrollbar {
      display: none;
    }
  }

  .p-search-filter {
    position: relative;
    display: inline-flex;
    flex: none;
    align-items: center;
    height: 1.625rem;
    padding-inline: 0.625rem;
    border: 1px solid var(--p-border);
    border-radius: 999px;
    background: var(--p-bg);
    color: var(--p-fg-muted);
    font-family: inherit;
    font-size: var(--p-text-xs);
    font-weight: 550;
    line-height: 1;
    white-space: nowrap;
    cursor: pointer;
    transition:
      background-color var(--p-dur) var(--p-ease),
      border-color var(--p-dur) var(--p-ease),
      color var(--p-dur) var(--p-ease);
  }

  .p-search-filter:hover,
  .p-search-filter:focus-visible {
    border-color: var(--p-border-strong);
    color: var(--p-fg);
  }

  .p-search-filter.is-active {
    border-color: var(--p-accent);
    background: var(--p-accent-soft);
    color: var(--p-accent-text, var(--p-accent));
  }

  .p-search-error {
    display: flex;
    flex-direction: column;
    align-items: center;
    gap: 0.75rem;
    padding: 1.75rem 1rem;
  }

  .p-search-error .p-search-state {
    padding: 0;
  }

  .p-search-retry {
    display: inline-flex;
    align-items: center;
    height: 2rem;
    padding-inline: 0.875rem;
    border: 1px solid var(--p-border-strong);
    border-radius: var(--p-radius-xs);
    background: var(--p-raised);
    color: var(--p-fg);
    font-family: inherit;
    font-size: var(--p-text-xs);
    font-weight: 550;
    cursor: pointer;
    transition:
      background-color var(--p-dur) var(--p-ease),
      border-color var(--p-dur) var(--p-ease);
  }

  .p-search-retry:hover,
  .p-search-retry:focus-visible {
    background: var(--p-surface);
  }

  .p-search-body {
    flex: 1;
    overflow-y: auto;
    overscroll-behavior: contain;
    padding: 0.5rem 0.5rem 1rem;
    scroll-padding-block: 0.5rem 1rem;
  }

  .p-search-state {
    margin: 0;
    padding: 2.25rem 1rem;
    text-align: center;
    font-size: var(--p-text-sm);
    color: var(--p-fg-muted);
  }

  .p-search-list {
    display: flex;
    flex-direction: column;
    gap: 2px;
    margin: 0;
    padding: 0;
    list-style: none;
  }

  .p-search-hit {
    position: relative;
    display: flex;
    align-items: center;
    border-radius: 8px;
    transition: background-color var(--p-dur) var(--p-ease);
  }

  .p-search-hit.is-selected {
    background: var(--p-key-bg);
    box-shadow: inset 0 0 0 1px var(--p-key-ring);
  }

  .p-search-link {
    display: flex;
    flex-direction: column;
    gap: 0.2rem;
    flex: 1;
    min-width: 0;
    overflow: hidden;
    padding: 0.75rem 0.875rem;
    color: var(--p-fg);
    text-decoration: none;
  }

  .p-search-crumbs {
    font-size: var(--p-text-xs);
    font-weight: 500;
    color: var(--p-fg-subtle);
    overflow: hidden;
    text-overflow: ellipsis;
    white-space: nowrap;
  }

  .p-search-title-row {
    display: flex;
    flex-wrap: wrap;
    align-items: center;
    gap: 0.25rem 0.5rem;
    min-width: 0;
  }

  .p-search-title {
    font-size: 0.9375rem;
    font-weight: 600;
    line-height: 1.35;
    overflow-wrap: break-word;
    color: var(--p-fg);
    transition: color var(--p-dur) var(--p-ease);
  }

  .p-search-hit.is-selected .p-search-title {
    color: var(--p-fg);
  }

  .p-search-heading {
    display: inline-flex;
    align-items: center;
    gap: 0.2rem;
    min-width: 0;
    max-width: 100%;
    font-size: var(--p-text-xs);
    font-weight: 500;
    color: var(--p-fg-muted);
  }

  .p-search-heading :global(.p-search-heading-icon) {
    flex: none;
  }

  .p-search-heading-text {
    min-width: 0;
    overflow: hidden;
    text-overflow: ellipsis;
    white-space: nowrap;
  }

  .p-search-snippet {
    font-size: 0.8125rem;
    line-height: 1.45;
    overflow-wrap: break-word;
    color: var(--p-fg-muted);
    overflow: hidden;
    display: -webkit-box;
    line-clamp: 2;
    -webkit-line-clamp: 2;
    -webkit-box-orient: vertical;
  }

  .p-search-snippet mark {
    background: none;
    color: var(--p-accent);
    font-weight: 600;
  }

  .p-search-hit :global(.p-search-enter) {
    flex: none;
    margin-right: 0.875rem;
    color: var(--p-fg-subtle);
  }

  .p-search-foot {
    position: relative;
    z-index: 1;
    display: flex;
    flex-wrap: wrap;
    align-items: center;
    gap: 0.75rem 1rem;
    padding: 0.625rem 1rem;
    border-top: 1px solid var(--p-border);
    font-size: var(--p-text-xs);
    color: var(--p-fg-muted);
  }

  .p-search-hint {
    display: inline-flex;
    align-items: center;
    flex: none;
    gap: 0.35rem;
    white-space: nowrap;
  }

  @media (width < 640px) {
    .p-search-backdrop {
      padding: 0.75rem;
    }

    .p-search-foot {
      display: none;
    }
  }
</style>

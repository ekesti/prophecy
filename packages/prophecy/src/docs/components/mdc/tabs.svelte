<!--
  @component
  Accessible tabbed container with Svelte 5 context registration, zero-flash
  SSR (tab 0 active by default), arrow-key navigation, and optional `group`
  sync across sibling instances and `localStorage`.
-->
<script lang="ts">
  import type { Snippet } from 'svelte'

  import {
    makeTabRegistrar,
    nextTabIndex,
    readTabGroup,
    setTabsContext,
    subscribeTabGroup,
    writeTabGroup,
  } from '../context.ts'
  import type { TabItem } from '../context.ts'

  interface Props {
    readonly defaultValue?: string
    readonly group?: string
    readonly label?: string
    readonly class?: string
    readonly children?: Snippet
  }

  let {
    defaultValue,
    group,
    label = 'Tabs',
    class: className = '',
    children,
  }: Props = $props()

  const uid = $props.id()
  const items = $state<TabItem[]>([])
  let selectedValue = $state<string | undefined>(undefined)
  const activeValue = $derived(selectedValue ?? defaultValue)
  let tablistEl = $state<HTMLDivElement | undefined>(undefined)

  setTabsContext(
    makeTabRegistrar({
      prefix: `p-tabs-${uid}`,
      getItems: () => items,
      getActive: () => activeValue,
    }),
  )

  function isSelected(item: TabItem, index: number): boolean {
    if (activeValue === undefined) return index === 0

    return activeValue === item.value
  }

  function hasValue(value: string): boolean {
    return items.some((item) => item.value === value)
  }

  function select(value: string): void {
    selectedValue = value
    if (group) writeTabGroup(group, value)
  }

  function focusTab(index: number): void {
    if (!tablistEl) return
    const buttons =
      tablistEl.querySelectorAll<HTMLButtonElement>('[role="tab"]')

    buttons[index]?.focus()
  }

  function onKeydown(event: KeyboardEvent, index: number): void {
    const next = nextTabIndex(event.key, index, items.length)
    const target = next === undefined ? undefined : items[next]

    if (!target || next === undefined) return
    event.preventDefault()
    select(target.value)
    focusTab(next)
  }

  $effect(() => {
    if (!group) return
    const stored = readTabGroup(group)

    if (stored && hasValue(stored)) selectedValue = stored

    return subscribeTabGroup(group, (value) => {
      if (hasValue(value)) selectedValue = value
    })
  })
</script>

<div class="p-tabs {className}">
  <div class="p-tabs-panels">
    {@render children?.()}
  </div>
  <div
    bind:this={tablistEl}
    class="p-tabs-bar"
    role="tablist"
    aria-label={label}
  >
    {#each items as item, idx (item.id)}
      {@const selected = isSelected(item, idx)}
      <button
        type="button"
        role="tab"
        id={item.id}
        class="p-tab-btn"
        class:is-active={selected}
        aria-selected={selected}
        aria-controls={item.panelId}
        tabindex={selected ? 0 : -1}
        onclick={() => select(item.value)}
        onkeydown={(event) => onKeydown(event, idx)}
      >
        <span>{item.label}</span>
        {#if item.badge}
          <span class="p-tab-badge">{item.badge}</span>
        {/if}
      </button>
    {/each}
  </div>
</div>

<style>
  .p-tabs {
    display: flex;
    flex-direction: column;
    margin: 1.5rem 0;
    border: 1px solid var(--p-border);
    border-radius: var(--p-radius-md);
    background: var(--p-bg);
    overflow: hidden;
  }

  /* Panels execute first during SSR so tab labels populate before bar renders. */
  .p-tabs-bar {
    order: -1;
    display: flex;
    align-items: stretch;
    gap: 0.125rem;
    overflow-x: auto;
    padding: 0 0.5rem;
    border-bottom: 1px solid var(--p-border);
    background: var(--p-surface);
  }

  .p-tab-btn {
    position: relative;
    display: inline-flex;
    align-items: center;
    gap: 0.4rem;
    flex: none;
    padding: 0.625rem 0.75rem;
    border: 0;
    background: transparent;
    color: var(--p-fg-muted);
    font-family: var(--p-font-sans);
    font-size: var(--p-text-sm);
    font-weight: 550;
    line-height: 1.25;
    white-space: nowrap;
    cursor: pointer;
    transition: color var(--p-dur) var(--p-ease);
  }

  .p-tab-btn::after {
    content: '';
    position: absolute;
    inset: auto 0.25rem 0;
    height: 2px;
    background: var(--p-accent);
    transform: scaleX(0);
    transform-origin: center;
    transition: transform var(--p-dur) var(--p-ease);
  }

  .p-tab-btn:hover,
  .p-tab-btn:focus-visible {
    color: var(--p-fg);
  }

  .p-tab-btn.is-active {
    color: var(--p-fg);
    font-weight: 650;
  }

  .p-tab-btn.is-active::after {
    transform: scaleX(1);
  }

  .p-tab-badge {
    padding: 0.05rem 0.35rem;
    border: 1px solid var(--p-border);
    border-radius: var(--p-radius-xs);
    font-family: var(--p-font-mono);
    font-size: 0.6875rem;
    font-weight: 500;
    color: var(--p-fg-muted);
  }

  .p-tabs-panels {
    min-width: 0;
  }
</style>

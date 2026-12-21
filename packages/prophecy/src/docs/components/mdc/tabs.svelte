<!--
  @component
  Accessible tabbed container with Svelte 5 context registration, zero-flash
  SSR (tab 0 active by default), arrow-key navigation, and optional `group`
  sync across sibling instances and `localStorage`.
-->
<script lang="ts">
  import { untrack } from 'svelte'
  import type { Snippet } from 'svelte'
  import { prefersReducedMotion } from 'svelte/motion'

  import { scrollFade } from '../../../ui'
  import {
    makeTabRegistrar,
    nextTabIndex,
    readTabGroup,
    scrollTabIntoView,
    seedTabItems,
    setTabsContext,
    subscribeTabGroup,
    writeTabGroup,
  } from '../context'
  import type { TabItem, TabSeed } from '../context'
  import TabPanels from '../tab-panels.svelte'

  export interface Props {
    readonly defaultValue?: string
    readonly group?: string
    readonly label?: string
    readonly tabs?: readonly TabSeed[]
    readonly class?: string
    readonly children?: Snippet
  }

  let {
    defaultValue,
    group,
    label = 'Tabs',
    tabs,
    class: className = '',
    children,
  }: Props = $props()

  const uid = $props.id()
  const prefix = `p-tabs-${uid}`
  const items = $state<TabItem[]>(untrack(() => seedTabItems(prefix, tabs)))
  let selectedValue = $state<string | undefined>(undefined)
  const activeValue = $derived(selectedValue ?? defaultValue)
  let tablistEl = $state<HTMLDivElement | undefined>(undefined)

  setTabsContext(
    makeTabRegistrar({
      prefix,
      getItems: () => items,
      getActive: () => activeValue,
    }),
  )

  function is_selected(item: TabItem, index: number): boolean {
    if (activeValue === undefined) return index === 0

    return activeValue === item.value
  }

  function has_value(value: string): boolean {
    return items.some((item) => item.value === value)
  }

  function select(value: string, index?: number): void {
    selectedValue = value
    if (group) writeTabGroup(group, value)
    if (index !== undefined) {
      scrollTabIntoView(tablistEl, index, prefersReducedMotion.current)
    }
  }

  function focus_tab(index: number): void {
    if (!tablistEl) return
    const buttons =
      tablistEl.querySelectorAll<HTMLButtonElement>('[role="tab"]')

    buttons[index]?.focus()
  }

  function on_keydown(event: KeyboardEvent, index: number): void {
    const next = nextTabIndex(event.key, index, items.length)
    const target = next === undefined ? undefined : items[next]

    if (!target || next === undefined) return
    event.preventDefault()
    select(target.value, next)
    focus_tab(next)
  }

  $effect(() => {
    if (!group) return
    const stored = readTabGroup(group)

    if (stored && has_value(stored)) selectedValue = stored

    return subscribeTabGroup(group, (value) => {
      if (has_value(value)) selectedValue = value
    })
  })
</script>

<div class="p-tabs {className}">
  <div
    bind:this={tablistEl}
    class="p-tabs-bar"
    role="tablist"
    aria-label={label}
    {@attach scrollFade(28)}
  >
    {#each items as item, idx (item.id)}
      {@const selected = is_selected(item, idx)}
      <button
        type="button"
        role="tab"
        id={item.id}
        class="p-tab-btn"
        class:is-active={selected}
        aria-selected={selected}
        aria-controls={item.panelId}
        tabindex={selected ? 0 : -1}
        onclick={() => select(item.value, idx)}
        onkeydown={(event) => on_keydown(event, idx)}
      >
        <span>{item.label}</span>
        {#if item.badge}
          <span class="p-tab-badge">{item.badge}</span>
        {/if}
      </button>
    {/each}
  </div>
  <TabPanels class="p-tabs-panels" active={activeValue} {children} />
</div>

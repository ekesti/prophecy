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
  import TabPanels from '../tab-panels.svelte'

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
  <TabPanels class="p-tabs-panels" active={activeValue} {children} />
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

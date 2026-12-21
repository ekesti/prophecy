<!--
  @component
  Tabbed wrapper over multiple fenced code blocks. Descendant `ProsePre`
  blocks register themselves automatically using `filename || language`.
-->
<script lang="ts">
  import type { Snippet } from 'svelte'
  import { prefersReducedMotion } from 'svelte/motion'

  import {
    computeTabFade,
    makeTabRegistrar,
    nextTabIndex,
    readTabGroup,
    scrollTabIntoView,
    setCodeGroupContext,
    subscribeTabGroup,
    writeTabGroup,
  } from '../context'
  import type { TabFadeState, TabItem } from '../context'
  import TabPanels from '../tab-panels.svelte'

  interface _Props {
    readonly defaultValue?: string
    readonly group?: string
    readonly label?: string
    readonly class?: string
    readonly children?: Snippet
  }

  let {
    defaultValue,
    group,
    label = 'Code examples',
    class: className = '',
    children,
  }: _Props = $props()

  const uid = $props.id()
  const items = $state<TabItem[]>([])
  let selectedValue = $state<string | undefined>(undefined)
  const activeValue = $derived(selectedValue ?? defaultValue)
  let tablistEl = $state<HTMLDivElement | undefined>(undefined)
  let fadeState = $state<TabFadeState>('none')

  setCodeGroupContext(
    makeTabRegistrar({
      prefix: `p-cg-${uid}`,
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

  function update_fade(): void {
    fadeState = tablistEl ? computeTabFade(tablistEl) : 'none'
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
    const el = tablistEl

    void items.length
    if (!el) return
    update_fade()
    if (typeof ResizeObserver === 'undefined') return
    const observer = new ResizeObserver(update_fade)

    observer.observe(el)
    return () => observer.disconnect()
  })

  $effect(() => {
    if (!group) return
    const stored = readTabGroup(group)

    if (stored && has_value(stored)) selectedValue = stored

    return subscribeTabGroup(group, (value) => {
      if (has_value(value)) selectedValue = value
    })
  })
</script>

<div class="p-code-group {className}">
  <div
    bind:this={tablistEl}
    class="p-code-group-bar"
    role="tablist"
    aria-label={label}
    data-fade={fadeState}
    onscroll={update_fade}
  >
    {#each items as item, idx (item.id)}
      {@const selected = is_selected(item, idx)}
      <button
        type="button"
        role="tab"
        id={item.id}
        class="p-cg-tab"
        class:is-active={selected}
        aria-selected={selected}
        aria-controls={item.panelId}
        tabindex={selected ? 0 : -1}
        onclick={() => select(item.value, idx)}
        onkeydown={(event) => on_keydown(event, idx)}
      >
        <span class="p-cg-label">{item.label}</span>
        {#if item.badge}
          <span class="p-cg-lang">{item.badge}</span>
        {/if}
      </button>
    {/each}
  </div>
  <TabPanels class="p-code-group-panels" active={activeValue} {children} />
</div>

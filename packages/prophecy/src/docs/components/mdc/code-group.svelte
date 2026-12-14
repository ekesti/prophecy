<!--
  @component
  Tabbed wrapper over multiple fenced code blocks. Descendant `ProsePre`
  blocks register themselves automatically using `filename || language`.
-->
<script lang="ts">
  import type { Snippet } from 'svelte'

  import {
    makeTabRegistrar,
    nextTabIndex,
    readTabGroup,
    setCodeGroupContext,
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
    label = 'Code examples',
    class: className = '',
    children,
  }: Props = $props()

  const uid = $props.id()
  const items = $state<TabItem[]>([])
  let selectedValue = $state<string | undefined>(undefined)
  const activeValue = $derived(selectedValue ?? defaultValue)
  let tablistEl = $state<HTMLDivElement | undefined>(undefined)

  setCodeGroupContext(
    makeTabRegistrar({
      prefix: `p-cg-${uid}`,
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

<div class="p-code-group {className}">
  <div class="p-code-group-panels">
    {@render children?.()}
  </div>
  <div
    bind:this={tablistEl}
    class="p-code-group-bar"
    role="tablist"
    aria-label={label}
  >
    {#each items as item, idx (item.id)}
      {@const selected = isSelected(item, idx)}
      <button
        type="button"
        role="tab"
        id={item.id}
        class="p-cg-tab"
        class:is-active={selected}
        aria-selected={selected}
        aria-controls={item.panelId}
        tabindex={selected ? 0 : -1}
        onclick={() => select(item.value)}
        onkeydown={(event) => onKeydown(event, idx)}
      >
        <span class="p-cg-label">{item.label}</span>
        {#if item.badge}
          <span class="p-cg-lang">{item.badge}</span>
        {/if}
      </button>
    {/each}
  </div>
</div>

<style>
  .p-code-group {
    display: flex;
    flex-direction: column;
    margin: 1.5rem 0;
    border: 1px solid var(--p-border);
    border-radius: var(--p-radius-md);
    background: var(--p-code-bg);
    overflow: hidden;
  }

  .p-code-group-bar {
    order: -1;
    display: flex;
    align-items: stretch;
    gap: 0.125rem;
    overflow-x: auto;
    padding: 0 0.5rem;
    border-bottom: 1px solid var(--p-border);
    background: var(--p-code-header);
  }

  .p-cg-tab {
    position: relative;
    display: inline-flex;
    align-items: center;
    gap: 0.45rem;
    flex: none;
    min-height: 2.375rem;
    padding: 0.5rem 0.75rem;
    border: 0;
    background: transparent;
    color: var(--p-fg-muted);
    font-family: var(--p-font-mono);
    font-size: 0.8125rem;
    font-weight: 500;
    white-space: nowrap;
    cursor: pointer;
    transition: color var(--p-dur) var(--p-ease);
  }

  .p-cg-tab::after {
    content: '';
    position: absolute;
    inset: auto 0.25rem 0;
    height: 2px;
    background: var(--p-accent);
    transform: scaleX(0);
    transition: transform var(--p-dur) var(--p-ease);
  }

  .p-cg-tab:hover,
  .p-cg-tab:focus-visible {
    color: var(--p-fg);
  }

  .p-cg-tab.is-active {
    color: var(--p-fg);
    font-weight: 600;
  }

  .p-cg-tab.is-active::after {
    transform: scaleX(1);
  }

  .p-cg-lang {
    font-size: 0.65rem;
    font-weight: 600;
    letter-spacing: var(--p-tracking-kicker);
    text-transform: uppercase;
    color: var(--p-fg-subtle);
  }

  .p-code-group-panels {
    min-width: 0;
  }
</style>

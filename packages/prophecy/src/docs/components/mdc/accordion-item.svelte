<!--
  @component
  Progressive-enhancement disclosure item built on native `<details>` and
  `<summary>`. Works with zero client JavaScript; when hydrated, coordinates
  exclusive `name` groups in script so both opening and closing siblings
  animate smoothly via `grid-template-rows` with no last-frame jump.
-->
<script module lang="ts">
  interface _GroupEntry {
    close(): void
  }

  const GROUPS = new WeakMap<object, Map<string, Set<_GroupEntry>>>()

  function get_group(root: object, name: string): Set<_GroupEntry> {
    let byName = GROUPS.get(root)

    if (!byName) {
      byName = new Map()
      GROUPS.set(root, byName)
    }
    let set = byName.get(name)

    if (!set) {
      set = new Set()
      byName.set(name, set)
    }
    return set
  }

  function register_group_item(
    root: object,
    name: string,
    entry: _GroupEntry,
  ): () => void {
    const set = get_group(root, name)

    set.add(entry)
    return () => {
      set.delete(entry)
      if (set.size === 0) GROUPS.get(root)?.delete(name)
    }
  }

  function close_group_siblings(
    root: object,
    name: string,
    self: _GroupEntry,
  ): void {
    const set = GROUPS.get(root)?.get(name)

    if (!set) return
    for (const item of set) {
      if (item !== self) item.close()
    }
  }
</script>

<script lang="ts">
  import { untrack } from 'svelte'
  import type { Snippet } from 'svelte'

  import { toBool } from '../context'
  import Icon from '../icon.svelte'

  export interface Props {
    readonly title: string
    readonly open?: boolean | string
    readonly name?: string
    readonly class?: string
    readonly children?: Snippet
  }

  let {
    title,
    open,
    name,
    class: className = '',
    children,
  }: Props = $props()

  const initialOpen = untrack(() => toBool(open, false))
  let detailsEl = $state<HTMLDetailsElement | undefined>(undefined)
  let panelEl = $state<HTMLDivElement | undefined>(undefined)
  let hydrated = $state(false)
  let domOpen = $state(initialOpen)
  let visualOpen = $state(initialOpen)
  let prevPropOpen = initialOpen
  let rafId = 0

  const selfEntry: _GroupEntry = {
    close() {
      cancel_frame()
      if (visualOpen) {
        visualOpen = false
        return
      }
      if (domOpen && reduced_motion()) domOpen = false
    },
  }

  function reduced_motion(): boolean {
    if (typeof window === 'undefined') return false
    return window.matchMedia('(prefers-reduced-motion: reduce)').matches
  }

  function cancel_frame(): void {
    if (rafId && typeof window !== 'undefined') {
      window.cancelAnimationFrame(rafId)
      rafId = 0
    }
  }

  function close_siblings(): void {
    if (!name || !detailsEl) return
    close_group_siblings(detailsEl.getRootNode(), name, selfEntry)
  }

  function open_animated(): void {
    close_siblings()
    if (domOpen) {
      visualOpen = true
      return
    }
    domOpen = true
    visualOpen = false
    rafId = window.requestAnimationFrame(() => {
      rafId = 0
      void panelEl?.getBoundingClientRect()
      visualOpen = true
    })
  }

  function handle_trigger_click(event: MouseEvent): void {
    if (typeof window === 'undefined' || reduced_motion()) return
    event.preventDefault()
    cancel_frame()
    if (!visualOpen) {
      open_animated()
      return
    }
    visualOpen = false
  }

  function handle_transition_end(event: TransitionEvent): void {
    if (event.propertyName !== 'grid-template-rows') return
    if (!visualOpen && domOpen) {
      domOpen = false
    }
  }

  function sync_native_toggle(isOpen: boolean): void {
    domOpen = isOpen
    visualOpen = isOpen
    if (isOpen) close_siblings()
  }

  function handle_toggle(): void {
    if (!hydrated || !detailsEl || rafId) return
    if (detailsEl.open !== domOpen) sync_native_toggle(detailsEl.open)
  }

  $effect(() => {
    hydrated = true
    if (!name || !detailsEl) return
    return register_group_item(detailsEl.getRootNode(), name, selfEntry)
  })

  $effect(() => {
    const nextOpen = toBool(open, false)

    if (nextOpen === prevPropOpen) return
    prevPropOpen = nextOpen
    cancel_frame()
    domOpen = nextOpen
    visualOpen = nextOpen
  })

  $effect(() => () => cancel_frame())
</script>

<details
  bind:this={detailsEl}
  class="p-accordion-item {className}"
  open={domOpen || undefined}
  data-state={visualOpen ? 'open' : 'closed'}
  name={hydrated ? undefined : name}
  ontoggle={handle_toggle}
>
  <summary class="p-accordion-trigger" onclick={handle_trigger_click}>
    <Icon name="chevron" size={15} class="p-accordion-chevron" />
    <span class="p-accordion-title">{title}</span>
  </summary>
  <div
    bind:this={panelEl}
    class="p-accordion-panel"
    ontransitionend={handle_transition_end}
  >
    <div class="p-accordion-panel-inner">
      <div class="p-accordion-body">
        {@render children?.()}
      </div>
    </div>
  </div>
</details>

<style>
  .p-accordion-item {
    margin: 1rem 0;
    border-block: 1px solid var(--p-border);
  }

  .p-accordion-trigger {
    display: flex;
    align-items: flex-start;
    gap: 0.75rem;
    padding: 1rem 0;
    list-style: none;
    cursor: pointer;
    user-select: none;
    font-family: var(--p-font-sans);
    font-size: 1rem;
    font-weight: 550;
    line-height: 1.4;
    color: var(--p-fg);
    transition: color var(--p-dur) var(--p-ease);
  }

  .p-accordion-trigger::-webkit-details-marker {
    display: none;
  }

  .p-accordion-trigger:hover {
    color: var(--p-accent);
  }

  .p-accordion-item :global(.p-accordion-chevron) {
    flex: none;
    order: 1;
    margin-top: 0.25rem;
    margin-left: auto;
    color: var(--p-fg-muted);
    transition:
      rotate var(--p-dur-slow) var(--p-ease),
      color var(--p-dur) var(--p-ease);
  }

  .p-accordion-item[data-state='open']
    > .p-accordion-trigger
    :global(.p-accordion-chevron) {
    rotate: 90deg;
    color: var(--p-accent);
  }

  .p-accordion-title {
    min-width: 0;
  }

  .p-accordion-panel {
    display: grid;
    grid-template-rows: 0fr;
    opacity: 0;
    transition:
      grid-template-rows var(--p-dur-slow) cubic-bezier(0.25, 0.1, 0.25, 1),
      opacity var(--p-dur-slow) cubic-bezier(0.25, 0.1, 0.25, 1);
  }

  .p-accordion-item[data-state='open'] > .p-accordion-panel {
    grid-template-rows: 1fr;
    opacity: 1;
  }

  .p-accordion-panel-inner {
    min-height: 0;
    overflow: hidden;
  }

  .p-accordion-body {
    padding: 0 0 1.125rem;
    font-size: 0.9375rem;
    line-height: 1.65;
    color: var(--p-fg-muted);
  }

  .p-accordion-body :global(> :first-child) {
    margin-top: 0;
  }

  .p-accordion-body :global(> :last-child) {
    margin-bottom: 0;
  }

  @media (prefers-reduced-motion: reduce) {
    .p-accordion-panel,
    .p-accordion-item :global(.p-accordion-chevron) {
      transition: none;
    }
  }
</style>

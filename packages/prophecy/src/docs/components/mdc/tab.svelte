<!--
  @component
  Single tab panel inside `<Tabs>`. Registers its label/value with the parent
  context during initialization so SSR renders tab 0 open with zero flash.
-->
<script lang="ts">
  import { onDestroy } from 'svelte'
  import type { Snippet } from 'svelte'

  import { getTabsContext } from '../context.ts'

  interface Props {
    readonly label: string
    readonly value?: string
    readonly badge?: string
    readonly class?: string
    readonly children?: Snippet
  }

  let {
    label,
    value,
    badge,
    class: className = '',
    children,
  }: Props = $props()

  const ctx = getTabsContext()
  const registration = ctx?.register({
    get label() {
      return label
    },
    get value() {
      return value ?? label
    },
    get badge() {
      return badge
    },
  })

  const isActive = $derived(
    ctx && registration
      ? ctx.isActive(registration.value, registration.index)
      : true,
  )

  onDestroy(() => {
    if (ctx && registration) ctx.unregister(registration.id)
  })
</script>

<div
  class="p-tab-panel {className}"
  role="tabpanel"
  id={registration?.panelId}
  aria-labelledby={registration?.id}
  hidden={!isActive}
>
  {@render children?.()}
</div>

<style>
  .p-tab-panel {
    padding: 1rem 1.125rem;
  }

  .p-tab-panel[hidden] {
    display: none;
  }

  .p-tab-panel :global(> :first-child) {
    margin-top: 0;
  }

  .p-tab-panel :global(> :last-child) {
    margin-bottom: 0;
  }
</style>

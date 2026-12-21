<script lang="ts">
  import { onDestroy, tick } from 'svelte'
  import type { Snippet } from 'svelte'
  import { prefersReducedMotion } from 'svelte/motion'

  export interface Props {
    readonly active?: string
    readonly class: string
    readonly children?: Snippet
  }

  let { active, class: className, children }: Props = $props()
  let panels: HTMLDivElement
  let resize: Animation | undefined

  $effect.pre(() => {
    const selection = active
    if (!panels || prefersReducedMotion.current) return
    const start = panels.offsetHeight

    void tick().then(() => {
      if (!panels || selection !== active) return
      resize?.cancel()
      const end = panels.offsetHeight
      if (start === end) return
      resize = panels.animate(
        [{ height: `${start}px` }, { height: `${end}px` }],
        { duration: 220, easing: 'cubic-bezier(0.2, 0.9, 0.35, 1)' },
      )
    })
  })

  onDestroy(() => resize?.cancel())
</script>

<div bind:this={panels} class={className}>
  {@render children?.()}
</div>

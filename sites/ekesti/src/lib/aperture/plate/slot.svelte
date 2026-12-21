<!--
  @component
  One of the frame's detail lines, in a slot of its own, clipped across the
  line so a change rolls through it (motion/roll.ts). The outgoing line's copy sits
  over the new one at the slot's anchored edge, so a longer or shorter line
  only grows or shrinks away from that edge.
-->
<script lang="ts">
  import type { Snippet } from 'svelte'
  import type { ClassValue } from 'svelte/elements'

  interface _Props {
    /**
     * The line's key: the same line across frames has the same key.
     */
    key: string
    /**
     * The edge the line is set from.
     */
    anchor?: 'start' | 'end'
    class?: ClassValue
    children: Snippet
  }

  let { key, anchor = 'start', class: classes, children }: _Props = $props()
</script>

<span class={['slot', anchor, classes]}
  ><span data-roll={key}>{@render children()}</span></span
>

<style>
  .slot {
    position: relative;
    display: block;
    overflow: visible clip;
    overflow-clip-margin: 0.06em;
  }

  .slot > span {
    display: block;
    white-space: nowrap;
  }

  .slot > :global(.ghost) {
    position: absolute;
    top: 0;
  }

  .start > :global(.ghost) {
    left: 0;
  }

  .end > :global(.ghost) {
    right: 0;
  }
</style>

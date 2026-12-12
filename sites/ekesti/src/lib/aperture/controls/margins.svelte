<!--
  @component
  The index's margins: the frames either side of the one in the gate, the
  one before above the plate and the one after below it, as they lie on the
  film. Past either end they show the film's leader. Each side is set in two
  corners, hung from the points where the film's edges cross the plate's:
  the number and the facts left of the film, the name, note and contents
  right of it. Every line is a row of its own, read from the crossing
  outwards, so nothing moves when another line changes length; each rolls
  on with the film. Pressing a side runs the film that way.
-->
<script lang="ts">
  import ChevronDown from '@lucide/svelte/icons/chevron-down'
  import ChevronUp from '@lucide/svelte/icons/chevron-up'
  import type { Component } from 'svelte'

  import { type Frame, type Neighbour, leader } from '../frames/frames.ts'
  import Slot from '../plate/slot.svelte'

  interface Props {
    frames: readonly Frame[]
    /**
     * The frame in the gate.
     */
    gated: number
    open: boolean
    onstep: (direction: 1 | -1) => void
  }

  let { frames, gated, open, onstep }: Props = $props()

  interface Side {
    side: 'before' | 'after'
    item: Neighbour
    cue: string
    icon: Component
    go: 1 | -1
  }

  const current = $derived(frames[gated] ?? frames[0])

  const sides: Side[] = $derived([
    {
      side: 'before',
      item: frames[gated - 1] ?? leader('head'),
      cue: 'Previous',
      icon: ChevronUp,
      go: -1,
    },
    {
      side: 'after',
      item: frames[gated + 1] ?? leader('tail'),
      cue: 'Next',
      icon: ChevronDown,
      go: 1,
    },
  ])
</script>

<div class={['margins', { open }]} inert={!open}>
  {#each sides as { side, item, cue, icon: Icon, go } (side)}
    <button
      class={['corner', side, 'end']}
      type="button"
      aria-label="{cue} frame: {item.name}"
      onclick={() => {
        onstep(go)
      }}
    >
      {#each item.facts as [term, value], index (index)}
        <Slot key="{side}-fact-{index}" anchor="end" class="fact">
          <span class="label term">{term}</span>
          <span class="value">{value}</span>
        </Slot>
      {/each}
      <span class="label cue"
        ><Icon size={14} strokeWidth={2.25} aria-hidden="true" />{cue}</span
      >
      <Slot key="{side}-number" anchor="end" class="number"
        >{item.number}</Slot
      >
    </button>

    <button
      class={['corner', side, 'start']}
      type="button"
      tabindex="-1"
      aria-hidden="true"
      onclick={() => {
        onstep(go)
      }}
    >
      <Slot key="{side}-lines" class="contents"
        >{item.items.map((entry) => entry.name).join(' · ')}</Slot
      >
      <Slot key="{side}-note" class="label note">{item.note}</Slot>
      <Slot key="{side}-name" class="word">{item.name}</Slot>
    </button>
  {/each}

  <div class="current" aria-hidden="true">
    <span class="label cue">▸ Frame</span>
    <Slot key="current-number" anchor="end" class="number">
      {current.number}
    </Slot>
    <Slot key="current-name" anchor="end" class="current-name">
      {current.name}
    </Slot>
    <Slot key="current-note" anchor="end" class="label note">
      {current.note}
    </Slot>
  </div>
</div>

<style>
  /*
    In screen space. --s is the index's scale, as INDEX in plate/geometry.ts sets
    it: the plate is 32% of the height, or its right side 47% of the width.
    The film's column runs x 168 to 392 around the plate's x 280, at the
    screen's centre.
  */
  .margins {
    --s: min(32cqh / 160, 94cqw / 640);
    --edge: calc(8 * var(--s));
    position: absolute;
    inset: 0;
    pointer-events: none;
  }

  .corner {
    position: absolute;
    display: flex;
    flex-direction: column;
    gap: calc(3 * var(--s));
    color: color-mix(in oklab, var(--paper) 82%, var(--ink));
    opacity: 0;
    transition:
      opacity 0.3s var(--respond),
      color 0.3s var(--settle);
  }

  .corner:hover,
  .corner:focus-visible {
    color: var(--on-ink);
  }

  .open .corner {
    opacity: 1;
    pointer-events: auto;
    transition-duration: 0.6s, 0.3s;
    transition-delay: 0.4s, 0s;
  }

  .before {
    bottom: calc(50cqh + 80 * var(--s) + var(--edge));
  }

  /* Below the plate the rows run downwards from it: the nearest row first. */
  .after {
    top: calc(50cqh + 80 * var(--s) + var(--edge));
    flex-direction: column-reverse;
  }

  .end {
    right: calc(50cqw + 112 * var(--s) + var(--edge));
    align-items: flex-end;
    text-align: end;
  }

  .start {
    left: calc(50cqw + 112 * var(--s) + var(--edge));
    align-items: flex-start;
    text-align: start;
  }

  .cue {
    display: flex;
    align-items: center;
    gap: 6px;
    color: var(--vermilion-on-ink);
  }

  .corner :global(.number),
  .corner :global(.word),
  .current :global(.number) {
    font: 800 clamp(2.5rem, 36 * var(--s), 6.5rem) / 0.86 var(--grotesk);
    font-stretch: 66%;
    letter-spacing: -0.015em;
    text-transform: uppercase;
  }

  .corner :global(.number),
  .current :global(.number) {
    font-variant-numeric: tabular-nums;
  }

  /* The current frame's readout, directly to the left of the plate. */
  .current {
    position: absolute;
    top: 50cqh;
    right: calc(50cqw + 280 * var(--s) + var(--edge));
    translate: 0 -50%;
    display: flex;
    flex-direction: column;
    align-items: flex-end;
    gap: calc(3 * var(--s));
    text-align: end;
    color: var(--on-ink);
    opacity: 0;
    transition: opacity 0.3s var(--respond);
  }

  .open .current {
    opacity: 1;
    transition-duration: 0.6s;
    transition-delay: 0.4s;
  }

  .current :global(.current-name) {
    font: 800 clamp(1.125rem, 11 * var(--s), 2rem) / 1 var(--grotesk);
    font-stretch: 75%;
    letter-spacing: 0.01em;
    text-transform: uppercase;
  }

  .current :global(.note) {
    color: var(--on-ink-2);
  }

  .term {
    margin-right: 0.8em;
    color: var(--on-ink-2);
  }

  .value,
  .corner :global(.contents) {
    font: 700 clamp(0.9375rem, 6 * var(--s), 1.375rem) / 1.1 var(--grotesk);
    font-stretch: 75%;
    text-transform: uppercase;
  }

  .corner :global(.contents) {
    font-weight: 500;
    font-stretch: 85%;
    text-transform: none;
  }

  .corner :global(.note) {
    color: var(--on-ink-2);
  }

  /* Where the corners are too small to hold the type, they stay empty. */
  @media (max-height: 640px), (max-width: 900px) {
    .margins {
      display: none;
    }
  }

  @media (max-width: 1080px) {
    .current {
      display: none;
    }
  }

  @media (prefers-reduced-motion: reduce) {
    .open .corner,
    .open .current {
      transition-delay: 0s;
    }
  }
</style>

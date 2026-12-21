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
  import { strings } from '@ekesti/prophecy/runtime'
  import ChevronDown from '@lucide/svelte/icons/chevron-down'
  import ChevronUp from '@lucide/svelte/icons/chevron-up'
  import type { Component } from 'svelte'

  import type { Frame, Leaders, Neighbour } from '../frames/frames'
  import Slot from '../plate/slot.svelte'

  const t = strings('margins', {
    frame: 'FRAME',
    previous: 'Previous',
    next: 'Next',
    step: '{cue} frame: {name}',
  })

  interface _Props {
    frames: readonly Frame[]
    leaders: Leaders
    /**
     * The frame in the gate.
     */
    gated: number
    open: boolean
    onstep: (direction: 1 | -1) => void
  }

  let { frames, leaders, gated, open, onstep }: _Props = $props()

  interface _Side {
    side: 'before' | 'after'
    item: Neighbour
    cue: string
    icon: Component
    go: 1 | -1
  }

  const current = $derived(frames[gated] ?? frames[0])

  const sides: _Side[] = $derived([
    {
      side: 'before',
      item: frames[gated - 1] ?? leaders.head,
      cue: t.previous(),
      icon: ChevronUp,
      go: -1,
    },
    {
      side: 'after',
      item: frames[gated + 1] ?? leaders.tail,
      cue: t.next(),
      icon: ChevronDown,
      go: 1,
    },
  ])
</script>

<div class={['margins', { open }]} inert={!open}>
  {#each sides as { side, item, cue, icon: Icon, go } (side)}
    <button
      class={['corner', side, 'end']}
      class:limit={!frames[gated + go]}
      type="button"
      aria-label={t.step({ cue, name: item.name })}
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
    <span class="label cue">▸ {t.frame()}</span>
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
    In screen space. --s is the index's scale, as BACK in plate/geometry.ts sets
    it: the plate is 32% of the height, or its right side 47% of the width.
    The film's column runs x 168 to 392 around the plate's x 280, at the
    screen's centre.
  */
  .margins {
    --s: min(32cqh / 160, 94vw / 640);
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
    transition: color 0.3s var(--settle);
  }

  /*
    Everything here rides with the film, from the controller's --film (0
    out, 1 in) and --run (1 as the film threads in from below, -1 as it
    runs out above). Each part comes in over its own stretch of the run,
    from --from, the side the film passes first first, and travels with it
    by --travel; as the film runs out, each goes the same way.
  */
  .corner,
  .current {
    --shown: clamp(0, (var(--film, 0) - var(--from)) / 0.4, 1);
    opacity: var(--shown);
    translate: var(--dx, 0)
      calc((1 - var(--shown)) * var(--run, 1) * var(--travel, 0px));
  }

  .corner:hover,
  .corner:focus-visible {
    color: var(--on-ink);
  }

  .open .corner {
    pointer-events: auto;
  }

  /* Below the plate first, the film's leading side, then above it. */
  .after {
    --from: 0.3;
    --travel: calc(28 * var(--s));
  }

  .before {
    --from: 0.45;
    --travel: calc(28 * var(--s));
  }

  /* The facts and numbers left of the film trail a little behind. */
  .end {
    --from: 0.5;
  }

  .after.end {
    --from: 0.38;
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
    width: calc(50cqw - 288 * var(--s) - var(--margin));
    container: readout / inline-size;
    display: flex;
    flex-direction: column;
    align-items: flex-end;
    gap: calc(3 * var(--s));
    text-align: end;
    color: var(--on-ink);
    /* It comes out from behind the plate's left end, last. */
    --from: 0.55;
    --dx: calc((1 - var(--shown)) * 24 * var(--s));
    translate: var(--dx) -50%;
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
  @container readout (width < 8rem) {
    .current :global(.note) {
      display: none;
    }
  }

  @container readout (width < 6rem) {
    .current :global(.current-name) {
      font-size: 21cqw;
    }
  }

  @media (width < 680px) and (max-aspect-ratio: 20/23) {
    .margins {
      --s: min(24cqh / 160, 48cqw / 164);
    }
  }

  @media (max-height: 640px), (max-width: 900px) {
    .margins {
      --gutter: calc(50cqw - 112 * var(--s));
    }

    .current {
      container-type: normal;
      display: flex;
      right: auto;
      left: 0;
      top: auto;
      bottom: calc(50cqh + 80 * var(--s) + 10px);
      width: var(--gutter);
      align-items: center;
      translate: 0 calc((1 - var(--shown)) * 12px);
    }

    .current :global(.current-name) {
      font-size: min(3.6cqw, 1.125rem);
      font-stretch: 68%;
    }

    .current :global(.number) {
      color: var(--vermilion-on-ink);
      font-size: min(11cqw, 9cqh, 3.25rem);
    }

    .current .cue,
    .current :global(.note),
    .corner.limit,
    .corner.start,
    .corner :global(.fact),
    .corner :global(.number) {
      display: none;
    }

    .corner.end {
      right: 0;
      width: var(--gutter);
      min-height: 52px;
      align-items: center;
      justify-content: center;
      text-shadow: 0 1px 3px var(--ink);
    }

    .corner .cue {
      flex-direction: column;
      font-size: 0.625rem;
      font-weight: 650;
      color: var(--paper);
    }

    .after .cue {
      flex-direction: column-reverse;
    }

    .corner .cue :global(svg) {
      width: 20px;
      height: 20px;
      color: var(--vermilion-on-ink);
    }
  }
</style>

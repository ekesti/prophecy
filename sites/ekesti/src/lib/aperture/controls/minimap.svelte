<!--
  @component
  The full mark at the footer's end, as a three-stage map of the plate above
  it (leftmost, the default KE gate, and rightmost): the part on screen is
  lit and framed, the rest dimmed. Hovering it brings it up to a size to
  handle; clicking a dimmed side, or pressing the arrow keys, steps one
  stage in that direction. In film overview mode (`plain`), the frame turns
  off and the mark shows directly in full paper color.
-->
<script lang="ts">
  import { FULL, PLATE } from '#lib/brand/mark.ts'

  import {
    GATE_X,
    type PanRange,
    STAGES,
    type Stage,
  } from '../plate/geometry.ts'

  interface Props {
    /**
     * The plate's current pan, in plate units from its resting place.
     */
    pan: number
    /**
     * The active minimap stage.
     */
    stage: Stage
    /**
     * The pan's range, and half the screen's width, in plate units.
     */
    range: PanRange
    /**
     * Film overview mode: hide the viewport frame and show the mark
     * directly.
     */
    plain?: boolean
    /**
     * Asks to move to one of the three stages.
     */
    onstage: (stage: Stage) => void
  }

  let { pan, stage, range, plain = false, onstage }: Props = $props()

  const LABELS: Record<Stage, string> = {
    left: 'Left',
    center: 'KE',
    right: 'Right',
  }

  type SvgMouseEvent = MouseEvent & { currentTarget: SVGSVGElement }

  const left = $derived(Math.max(0, GATE_X + pan - range.half))
  const right = $derived(Math.min(PLATE.width, GATE_X + pan + range.half))

  function step(direction: -1 | 1): void {
    const next = STAGES[STAGES.indexOf(stage) + direction]
    if (next) {
      onstage(next)
    }
  }

  function click(event: SvgMouseEvent): void {
    if (plain) {
      return
    }
    const box = event.currentTarget.getBoundingClientRect()
    const x = ((event.clientX - box.left) / box.width) * PLATE.width
    if (x < left) {
      step(-1)
    } else if (x > right) {
      step(1)
    }
  }

  function keys(event: KeyboardEvent): void {
    const direction = { ArrowLeft: -1, ArrowRight: 1 }[event.key] as
      | -1
      | 1
      | undefined
    if (!plain && direction) {
      event.preventDefault()
      step(direction)
    }
  }
</script>

<svg
  class={['minimap', { plain }]}
  viewBox="0 0 {PLATE.width} {PLATE.height}"
  role="slider"
  tabindex={plain ? undefined : 0}
  aria-hidden={plain || undefined}
  aria-label="Plate in view"
  aria-orientation="horizontal"
  aria-valuemin={0}
  aria-valuemax={STAGES.length - 1}
  aria-valuenow={STAGES.indexOf(stage)}
  aria-valuetext={LABELS[stage]}
  onclick={click}
  onkeydown={keys}
>
  <defs>
    <clipPath id="minimap-view">
      <rect x={left} y="0" width={right - left} height={PLATE.height} />
    </clipPath>
  </defs>
  <path class="dim" d={FULL} fill-rule="evenodd" />
  <path
    class="lit"
    d={FULL}
    fill-rule="evenodd"
    clip-path="url(#minimap-view)"
  />
  <rect
    class="frame"
    x={left}
    y="1"
    width={right - left}
    height={PLATE.height - 2}
    rx="8"
  />
  {#if !plain}
    {#if left > 0}
      <rect class="zone" x="0" y="0" width={left} height={PLATE.height} />
    {/if}
    {#if right < PLATE.width}
      <rect
        class="zone"
        x={right}
        y="0"
        width={PLATE.width - right}
        height={PLATE.height}
      />
    {/if}
  {/if}
</svg>

<style>
  .minimap {
    display: block;
    height: 24px;
    width: auto;
    aspect-ratio: 600 / 160;
    overflow: visible;
    fill: var(--paper);
    cursor: default;
    transform-origin: right center;
    /* Its focus shows on the frame, never as the browser's ring around it. */
    outline: none;
    transition: scale 240ms var(--settle, ease);
  }

  .plain {
    pointer-events: none;
  }

  /* It grows only for a pointer that rests on it, and at once on focus. */
  .minimap:not(.plain):hover {
    scale: 1.9;
    transition-delay: 350ms;
  }

  .minimap:not(.plain):focus-visible {
    scale: 1.9;
    transition-delay: 0s;
  }

  .zone {
    fill: transparent;
    cursor: pointer;
  }

  .dim {
    opacity: 0.3;
    transition: opacity 300ms var(--respond, ease);
  }

  .plain .dim {
    opacity: 1;
  }

  .lit {
    transition: visibility 0s 0s;
  }

  .plain .lit {
    visibility: hidden;
    transition: visibility 0s 300ms;
  }

  .frame {
    fill: none;
    stroke: var(--vermilion-on-ink);
    stroke-width: 1.5px;
    vector-effect: non-scaling-stroke;
    transition: opacity 300ms var(--respond, ease);
  }

  .plain .frame {
    opacity: 0;
  }

  .minimap:focus-visible .frame {
    stroke-width: 2.5px;
  }

  @media (prefers-reduced-motion: reduce) {
    .dim,
    .lit,
    .frame {
      transition-duration: 0s;
      transition-delay: 0s;
    }
  }
</style>

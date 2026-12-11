<!--
  @component
  The full mark in the footer's band, as a map of the plate above it: the part on
  screen is lit and framed, the rest dimmed. Hovering it brings it up to a
  size to handle; dragging the frame, or pressing anywhere on the mark,
  pans the plate there, and the arrow keys pan it a step.
-->
<script lang="ts">
  import { FULL, GATE_X, PLATE } from './geometry.ts'

  interface Props {
    /**
     * The plate's pan, in plate units from its resting place.
     */
    pan: number
    /**
     * The pan's range, and half the screen's width, in plate units.
     */
    range: { lo: number; hi: number; half: number }
    /**
     * Asks for a pan: `instant` while dragging, eased otherwise.
     */
    onpan: (pan: number, instant: boolean) => void
  }

  let { pan, range, onpan }: Props = $props()

  /**
   * Arrow keys pan by this, in plate units.
   */
  const STEP = 24

  let map: SVGSVGElement
  /**
   * Where in the frame the drag took hold, in plate units from its centre.
   */
  let grip: number | undefined = $state()

  const left = $derived(Math.max(0, GATE_X + pan - range.half))
  const right = $derived(Math.min(PLATE.width, GATE_X + pan + range.half))

  function at(event: PointerEvent): number {
    const box = map.getBoundingClientRect()
    return ((event.clientX - box.left) / box.width) * PLATE.width
  }

  function down(event: PointerEvent): void {
    map.setPointerCapture(event.pointerId)
    const x = at(event)
    const inside = x >= left && x <= right
    grip = inside ? x - (GATE_X + pan) : 0
    if (!inside) {
      onpan(x - GATE_X, false)
    }
  }

  function move(event: PointerEvent): void {
    if (grip !== undefined) {
      onpan(at(event) - grip - GATE_X, true)
    }
  }

  function up(): void {
    grip = undefined
  }

  function keys(event: KeyboardEvent): void {
    const direction = { ArrowLeft: -1, ArrowRight: 1 }[event.key]
    if (direction) {
      event.preventDefault()
      onpan(pan + direction * STEP, false)
    }
  }
</script>

<svg
  class={['hint', { held: grip !== undefined }]}
  bind:this={map}
  viewBox="0 0 {PLATE.width} {PLATE.height}"
  role="slider"
  tabindex="0"
  aria-label="Plate in view"
  aria-orientation="horizontal"
  aria-valuemin={Math.round(range.lo)}
  aria-valuemax={Math.round(range.hi)}
  aria-valuenow={Math.round(pan)}
  onpointerdown={down}
  onpointermove={move}
  onpointerup={up}
  onpointercancel={up}
  onkeydown={keys}
>
  <defs>
    <clipPath id="hint-view">
      <rect x={left} y="0" width={right - left} height={PLATE.height} />
    </clipPath>
  </defs>
  <path class="dim" d={FULL} fill-rule="evenodd" />
  <path d={FULL} fill-rule="evenodd" clip-path="url(#hint-view)" />
  <rect
    class="frame"
    x={left}
    y="1"
    width={right - left}
    height={PLATE.height - 2}
    rx="8"
  />
</svg>

<style>
  .hint {
    display: block;
    height: 24px;
    width: auto;
    aspect-ratio: 600 / 160;
    overflow: visible;
    fill: var(--paper);
    cursor: grab;
    touch-action: none;
    transform-origin: center;
    /* Its focus shows on the frame, never as the browser's ring around it. */
    outline: none;
    transition: scale 240ms var(--settle, ease);
  }

  /* It grows only for a pointer that rests on it, and at once to be held. */
  .hint:hover {
    scale: 1.9;
    transition-delay: 350ms;
  }

  .hint:focus-visible,
  .held {
    scale: 1.9;
    transition-delay: 0s;
  }

  .held {
    cursor: grabbing;
  }

  .dim {
    opacity: 0.3;
  }

  .frame {
    fill: none;
    stroke: var(--vermilion-on-ink);
    stroke-width: 1.5px;
    vector-effect: non-scaling-stroke;
  }

  .hint:focus-visible .frame {
    stroke-width: 2.5px;
  }
</style>

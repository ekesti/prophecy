<!--
  @component
  What is around the plate when it steps back: a canvas of pieces filling
  the screen around it, above, below and at both sides, laid out by the
  canvas engine (canvas.ts) from the plate's place on the canvas and the
  header and footer bands. The layer is laid out at the canvas's scale,
  and the controller scales and moves it with the plate, so the pieces
  are always in their places around it. They show and go by dither, in
  the backdrop's ordered Bayer clusters (dither.ts): those nearest the
  plate first, spreading out. Laid out again only when the screen's size
  changes.
-->
<script lang="ts">
  import { onMount } from 'svelte'

  import Preset from '#lib/presets/preset.svelte'

  import { pose } from '../plate/geometry.ts'
  import { type Rect, type Region, compose } from './canvas.ts'
  import { CELL, STEPS, dither_masks } from './dither.ts'
  import { LAYOUT, PIECES } from './pieces.ts'

  interface Props {
    /**
     * The plate is stepped back, without the film: the pieces can be used.
     */
    shown: boolean
  }

  let { shown }: Props = $props()

  let layer: HTMLDivElement

  /**
   * How much of the dial each piece's dither takes: the rest is the spread
   * from the nearest piece to the farthest.
   */
  const SPAN = 0.55

  /**
   * The space between pieces, and between them and the plate and bands.
   */
  const GAP = 14

  let width = $state(0)
  let height = $state(0)

  /**
   * The plate's rectangle on the canvas, as the controller places it.
   */
  const plate = $derived.by((): Rect => {
    const { s, x, y } = pose('canvas', width, height)
    const left = width / 2 - x * s
    const top = height / 2 - y * s
    return { x: left, y: top, w: 600 * s, h: 160 * s }
  })

  /**
   * The header and footer bands' height, as the gate's scale sets it.
   */
  const band = $derived(height / 2 - 80 * pose('gate', width, height).s)

  const regions = $derived.by((): Region[] => {
    const top = band + GAP
    const bottom = height - band - GAP
    const right = plate.x + plate.w
    const foot = plate.y + plate.h
    const box = (x: number, y: number, w: number, h: number): Rect => ({
      x,
      y,
      w,
      h,
    })
    return [
      {
        ...LAYOUT.above,
        box: box(GAP, top, width - 2 * GAP, plate.y - GAP - top),
      },
      {
        ...LAYOUT.below,
        box: box(GAP, foot + GAP, width - 2 * GAP, bottom - foot - GAP),
      },
      {
        ...LAYOUT.left,
        box: box(GAP, plate.y, plate.x - 2 * GAP, plate.h),
      },
      {
        ...LAYOUT.right,
        box: box(right + GAP, plate.y, width - right - 2 * GAP, plate.h),
      },
    ]
  })

  /**
   * Each piece's place, and when its dither sets off: by its distance from
   * the plate, the nearest first.
   */
  const placed = $derived.by(() => {
    if (!width || !height) {
      return []
    }
    const rects = [...compose(regions, GAP)]
    const distances = rects.map(([, rect]) => apart(rect, plate))
    const far = Math.max(1, ...distances)
    return rects.map(([id, rect], index) => ({
      id,
      rect,
      from: (1 - SPAN) * (distances[index] / far),
    }))
  })

  /**
   * How far a rectangle's nearest edge is from the plate's.
   */
  function apart(rect: Rect, to: Rect): number {
    const dx = Math.max(to.x - (rect.x + rect.w), rect.x - (to.x + to.w), 0)
    const dy = Math.max(to.y - (rect.y + rect.h), rect.y - (to.y + to.h), 0)
    return Math.hypot(dx, dy)
  }

  let places: HTMLDivElement[] = $state([])
  let masks: string[] = []
  /**
   * The step each piece shows now, so a frame only writes what changed.
   */
  const steps = new WeakMap<HTMLElement, number>()

  onMount(() => {
    masks = dither_masks(devicePixelRatio)
  })

  /**
   * Places the layer with the plate: scaled by `scale` about the screen's
   * centre and moved by `x` and `y`, in pixels.
   */
  export function place(scale: number, x: number, y: number): void {
    layer.style.transform = `translate(${x}px, ${y}px) scale(${scale})`
  }

  /**
   * Shows the pieces as far as `around` says, 0 none to 1 all: each piece
   * steps through its share of the dither, by its `from`.
   */
  export function reveal(around: number): void {
    placed.forEach(({ from }, index) => {
      const place = places[index]
      const t = Math.min(1, Math.max(0, (around - from) / SPAN))
      const step = Math.round(t * STEPS)
      if (place && steps.get(place) !== step) {
        steps.set(place, step)
        draw(place, step)
      }
    })
  }

  function draw(place: HTMLDivElement, step: number): void {
    place.style.visibility = step ? 'visible' : 'hidden'
    place.style.maskImage = step < STEPS ? (masks[step] ?? '') : ''
  }
</script>

<div
  class={['around', { shown }]}
  inert={!shown}
  aria-hidden={!shown}
  bind:this={layer}
  bind:clientWidth={width}
  bind:clientHeight={height}
>
  {#each placed as { id, rect }, index (id)}
    <div
      class="place"
      bind:this={places[index]}
      style:left="{rect.x}px"
      style:top="{rect.y}px"
      style:width="{rect.w}px"
      style:height="{rect.h}px"
      style:--cell="{CELL * 8}px"
    >
      <Preset of={PIECES[id]} />
    </div>
  {/each}
</div>

<style>
  .around {
    position: absolute;
    inset: 0;
    pointer-events: none;
    will-change: transform;
  }

  .shown .place {
    pointer-events: auto;
  }

  /*
    Hidden until the controller shows them, step by step; a piece between
    steps is masked by its dither step's tile.
  */
  .place {
    position: absolute;
    visibility: hidden;
    mask-size: var(--cell) var(--cell);
  }
</style>

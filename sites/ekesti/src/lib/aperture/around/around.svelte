<!--
  @component
  What is around the plate when it steps back (the expanded view). Moves and
  scales with the plate via `place(scale, x, y)` and tracks the reveal dial
  via `reveal(around)`. A route may supply either a custom `expanded` Svelte 5
  snippet (receiving geometry and live reveal progress) or a declarative
  `canvas` spec laid out edge-to-edge by `canvas.ts` and revealed through
  radial ordered Bayer dither masks (`dither.ts`).
-->
<script lang="ts">
  import type { Snippet } from 'svelte'
  import type { Attachment } from 'svelte/attachments'

  import Preset from '#lib/presets/preset.svelte'

  import { band_height, portrait, pose } from '../plate/geometry.ts'
  import type { CanvasSpec, ExpandedContext } from '../surface.svelte.ts'
  import { type Rect, type Region, compose } from './canvas.ts'
  import { CELL, STEPS, dither_masks } from './dither.ts'

  interface Props {
    /**
     * The plate is stepped back, without the film: the expanded view is
     * live.
     */
    shown: boolean
    /**
     * Custom route-owned expanded view snippet. Takes precedence over
     * `canvas`.
     */
    expanded?: Snippet<[ExpandedContext]>
    /**
     * Declarative justified preset canvas spec, or `null` for an empty
     * canvas.
     */
    canvas?: CanvasSpec | null
  }

  let { shown, expanded, canvas = null }: Props = $props()

  let layer: HTMLDivElement

  /**
   * How much of the dial each piece's dither takes: the rest is the spread
   * from the nearest piece to the farthest.
   */
  const SPAN = 0.55

  let width = $state(0)
  let height = $state(0)
  let progress = $state(0)
  /**
   * The space between pieces, and between them and the plate.
   */
  const gap = $derived(
    Math.max(6, Math.min(14, Math.max(8, width / 72), height / 55)),
  )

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
   * The header and footer bands' height, capped on compact/portrait
   * viewports to the real bar height so canvas cards fill the vertical
   * viewport cleanly.
   */
  const band = $derived(band_height(width, height))
  const margin = $derived(portrait(width, height) ? plate.x : gap)
  const short = $derived(
    width >= 480 && plate.y - band < 170 ? canvas?.short : undefined,
  )

  const regions = $derived.by((): Region[] => {
    if (!canvas) {
      return []
    }
    const side = plate.x - 2 * gap
    const active = short ?? pick_layout(canvas, width, side)
    const bottom = height - band
    const right = plate.x + plate.w
    const foot = plate.y + plate.h
    const side_w = side >= 72 ? side : 0
    const right_w = side >= 72 ? width - right - 2 * gap : 0
    const min_lines = default_lines(canvas, width)
    return [
      {
        ...active.above,
        lines: Math.max(active.above.lines, min_lines),
        box: {
          x: margin,
          y: band,
          w: width - 2 * margin,
          h: plate.y - gap - band,
        },
      },
      {
        ...active.below,
        lines: Math.max(active.below.lines, min_lines),
        box: {
          x: margin,
          y: foot + gap,
          w: width - 2 * margin,
          h: bottom - foot - gap,
        },
      },
      {
        ...active.left,
        box: { x: gap, y: plate.y, w: side_w, h: plate.h },
      },
      {
        ...active.right,
        box: { x: right + gap, y: plate.y, w: right_w, h: plate.h },
      },
    ]
  })

  function default_lines(spec: CanvasSpec, viewport_w: number): number {
    return !spec.compact && viewport_w < 760 ? 2 : 1
  }

  function layout_tier(
    viewport_w: number,
    side_w: number,
    compact_below: number,
  ): 'compact' | 'medium' | 'wide' {
    if (viewport_w < compact_below) {
      return 'compact'
    }
    if (viewport_w < 1024 || side_w < 110) {
      return 'medium'
    }
    return 'wide'
  }

  function pick_layout(
    spec: CanvasSpec,
    viewport_w: number,
    side_w: number,
  ): CanvasSpec['layout'] {
    const medium = spec.medium ?? spec.layout
    const compact = spec.compact ?? medium
    const layouts = { compact, medium, wide: spec.layout }
    return layouts[layout_tier(viewport_w, side_w, spec.medium ? 680 : 900)]
  }

  /**
   * Each piece's place, and when its dither sets off: by its distance from
   * the plate, the nearest first.
   */
  const placed = $derived.by(() => {
    if (!canvas || !width || !height) {
      return []
    }
    const rects = [...compose(regions, gap)]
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

  const init_masks: Attachment<HTMLElement> = () => {
    masks = dither_masks(devicePixelRatio)
  }

  function apply_dither(around: number): void {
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

  // Re-sync newly mounted places when a route changes its canvas while stepped back.
  $effect(() => {
    if (!expanded && placed.length) {
      apply_dither(progress)
    }
  })

  /**
   * Places the layer with the plate: scaled by `scale` about the screen's
   * centre and moved by `x` and `y`, in pixels.
   */
  export function place(scale: number, x: number, y: number): void {
    layer.style.transform = `translate(${x}px, ${y}px) scale(${scale})`
  }

  /**
   * Shows the expanded view as far as `around` says, 0 none to 1 all.
   */
  export function reveal(around: number): void {
    progress = around
    if (!expanded) {
      apply_dither(around)
    }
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
  {@attach init_masks}
  bind:this={layer}
  bind:clientWidth={width}
  bind:clientHeight={height}
>
  {#if expanded}
    {@render expanded({ shown, progress, plate, band, width, height })}
  {:else if canvas}
    {#each placed as { id, rect }, index (id)}
      {@const piece = canvas.pieces[id]}
      {#if piece}
        <div
          class="place"
          bind:this={places[index]}
          style:left="{rect.x}px"
          style:top="{rect.y}px"
          style:width="{rect.w}px"
          style:height="{rect.h}px"
          style:--cell="{CELL * 8}px"
        >
          <Preset of={piece} />
        </div>
      {/if}
    {/each}
  {/if}
</div>

<style>
  .around {
    position: absolute;
    inset: 0;
    rotate: var(--plate-rot);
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
    container: piece / size;
    visibility: hidden;
    mask-size: var(--cell) var(--cell);
  }

  @media (width < 1024px), (height < 580px) {
    .place {
      background: var(--ink);
    }
  }
</style>

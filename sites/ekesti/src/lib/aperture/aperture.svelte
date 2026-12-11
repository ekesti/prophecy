<!--
  @component
  The aperture site. The Full plate holds 7.5–92.5% of the screen's height
  for good, in paper on an ink ground; the header and footer live collapsed
  in the ink bands above and below it, the page lives in the hole, the K's
  negative space names the frame and the E's arms carry its facts.
  Laid out by CSS alone, so it stands without script; the controller
  (aperture.ts) adds the intro, the film between frames, and the index,
  where the reel steps back and the film runs through the hole to choose a
  frame from.
-->
<script lang="ts">
  import { goto } from '$app/navigation'
  import { onMount, tick, type Snippet } from 'svelte'
  import { cubicInOut, cubicOut } from 'svelte/easing'
  import { Tween, prefersReducedMotion } from 'svelte/motion'

  import Footer from '#lib/station/footer.svelte'
  import Header from '#lib/station/header.svelte'

  import { Aperture } from './aperture.ts'
  import Card from './card.svelte'
  import Film from './film.svelte'
  import type { Frame } from './frames.ts'
  import { pan_range } from './geometry.ts'
  import Hint from './hint.svelte'
  import Intro from './intro.svelte'
  import Ledger from './ledger.svelte'
  import Margins from './margins.svelte'
  import Plate from './plate.svelte'
  import type { Gate } from './projector.ts'
  import Toggle from './toggle.svelte'

  interface Props {
    /**
     * The frame on screen now.
     */
    frame: Frame
    /**
     * Every frame, in film order.
     */
    frames: readonly Frame[]
    children: Snippet
  }

  let { frame, frames, children }: Props = $props()

  /**
   * Wheel travel that runs the film one frame, in pixels.
   */
  const WHEEL_STEP = 24
  /**
   * A wheel gesture ends once the wheel has been still this long, in
   * milliseconds. One gesture runs one frame, however long a trackpad's
   * momentum carries it on.
   */
  const WHEEL_QUIET = 160
  /**
   * The intro waits for fonts, so the first lines land in their own face,
   * but no longer than this, in milliseconds.
   */
  const PATIENCE = 3000
  /**
   * After this, the failsafe has already shown the page: skip the intro.
   */
  const LATE = 4500

  let site: HTMLDivElement
  let body: HTMLDivElement
  let lens: HTMLDivElement
  let hole: HTMLDivElement
  let reel: HTMLDivElement
  let veil: HTMLDivElement
  let header: HTMLDivElement
  let k: HTMLDivElement
  let ledger: HTMLDivElement
  let footer: HTMLDivElement
  let strip = $state<HTMLElement>()
  let toggle = $state<HTMLButtonElement>()
  let film: ReturnType<typeof Film>
  let intro: ReturnType<typeof Intro>
  let controller: Aperture | undefined

  /**
   * The index is open: the reel stepped back, the film in view.
   */
  let open = $state(false)
  /**
   * The frame in the gate, named in the K space: it changes as the frame
   * arrives, not when the film sets off.
   */
  let gated = $state(0)
  /**
   * The frame the film is running to while the index is open.
   */
  let cursor = 0
  /**
   * A frame is being pulled through: nothing else moves the reel.
   */
  let pulling = false
  let gesture = { sum: 0, spent: false }
  let quiet: ReturnType<typeof setTimeout> | undefined

  /**
   * The screen's size, for the plate's pan range.
   */
  let width = $state(0)
  let height = $state(0)
  /**
   * The plate's pan at the gate, in plate units from its resting place:
   * scrolling, or the header's map, slides it sideways to show the rest of
   * the mark.
   */
  const pan = new Tween(0, { duration: 420, easing: cubicOut })
  const range = $derived(pan_range(width, height))
  let returning = false

  const at = $derived(frames.indexOf(frame))
  const shown = $derived(open ? frames[gated] : frame)

  /**
   * What the projector moves between pages; in the index, navigation from
   * elsewhere closes it instead.
   */
  export const gate: Gate = {
    advance(direction, updated) {
      if (pulling) {
        return
      }
      if (open) {
        void close()
        return
      }
      controller?.advance(direction, updated)
    },
  }

  function clamp(value: number): number {
    return Math.min(range.hi, Math.max(range.lo, value))
  }

  /**
   * Pans the plate, eased, or at once while dragging. The index has its own
   * camera: no panning there.
   */
  function slide(target: number, instant = false): void {
    if (open || returning) {
      return
    }
    void pan.set(clamp(target), pace(instant))
  }

  function pace(instant: boolean): { duration?: number } {
    return instant || prefersReducedMotion.current ? { duration: 0 } : {}
  }

  /**
   * The index opens from the K and the E: a panned plate slides home first.
   */
  async function show(): Promise<void> {
    if (returning) {
      return
    }
    if (pan.target !== 0) {
      returning = true
      const duration = prefersReducedMotion.current ? 0 : 420
      await pan.set(0, { duration, easing: cubicInOut })
      returning = false
    }
    open = true
    cursor = gated = at
    await tick()
    film.focus_neighbour()
    await controller?.open()
  }

  async function close(): Promise<void> {
    if (strip?.contains(document.activeElement)) {
      toggle?.focus({ preventScroll: true })
    }
    open = false
    await controller?.close()
    cursor = gated = at
  }

  function flip(): void {
    if (!pulling) {
      void (open ? close() : show())
    }
  }

  /**
   * Runs the film one frame on in the index; past either end it gives and
   * springs back.
   */
  function step(direction: 1 | -1): void {
    const next = cursor + direction
    if (next < 0 || next >= frames.length) {
      controller?.bump(direction)
      return
    }
    cursor = next
    void controller?.glide(next - at, () => {
      gated = next
    })
  }

  /**
   * A frame chosen in the index: the film runs to it, its page comes in
   * behind its frame, and the reel steps forward again as the page takes
   * the hole back. The page's own frame just closes the index.
   */
  async function choose(target: Frame): Promise<void> {
    if (pulling || !controller) {
      return
    }
    const index = frames.indexOf(target)
    pulling = true
    cursor = index
    try {
      await controller.glide(index - at, () => {
        gated = index
      })
      if (index !== at) {
        await goto(target.path)
      }
      await tick()
    } finally {
      controller.settle()
      pulling = false
    }
    await close()
  }

  const KEYS: Record<string, () => void> = {
    Enter: () => void choose(frames[cursor]),
    Escape: () => void close(),
    ArrowDown: () => {
      step(1)
    },
    ArrowUp: () => {
      step(-1)
    },
  }

  function keys(event: KeyboardEvent): void {
    const action = KEYS[event.key]
    if (open && !pulling && action) {
      event.preventDefault()
      action()
    }
  }

  /**
   * One step a gesture: the first stretch of wheel travel runs the film in
   * the index, or slides the plate to its next stop outside it, and the
   * rest of the gesture, a trackpad's momentum included, is spent on
   * nothing until the wheel rests.
   */
  function wheel(event: WheelEvent): void {
    if (pulling) {
      return
    }
    clearTimeout(quiet)
    quiet = setTimeout(() => {
      gesture = { sum: 0, spent: false }
    }, WHEEL_QUIET)
    spend(open ? event.deltaY : event.deltaY + event.deltaX)
  }

  function spend(delta: number): void {
    if (gesture.spent) {
      return
    }
    gesture.sum += delta
    if (Math.abs(gesture.sum) >= WHEEL_STEP) {
      gesture.spent = true
      const direction = gesture.sum > 0 ? 1 : -1
      if (open) {
        step(direction)
      } else {
        stop(direction)
      }
    }
  }

  /**
   * Where the plate's pan comes to rest as it is scrolled: the E in full,
   * the resting place, then half a screen at a time to the plate's end.
   */
  const stops = $derived.by(() => {
    const { lo, hi, half } = range
    const reach = half > 0 ? Math.ceil(hi / half) : 0
    const between = Array.from(
      { length: reach },
      (_, index) => index * half,
    )
    return [...new Set([lo, ...between, hi])].sort((a, b) => a - b)
  })

  /**
   * Outside the index, scrolling down slides the plate on to its next stop
   * to the right, and scrolling up back to the left.
   */
  function stop(direction: 1 | -1): void {
    const here = pan.target
    const next =
      direction > 0
        ? stops.find((at) => at > here + 0.5)
        : stops.findLast((at) => at < here - 0.5)
    if (next !== undefined) {
      slide(next)
    }
  }

  // A resize can leave the pan past the new range's ends.
  $effect(() => {
    const kept = clamp(pan.target)
    if (kept !== pan.target) {
      void pan.set(kept, { duration: 0 })
    }
  })

  onMount(() => {
    if (!strip) {
      return
    }
    const live = new Aperture({
      site,
      body,
      lens,
      hole,
      reel,
      strip,
      veil,
      chrome: [header, k, ledger, footer],
      intro: intro.parts(),
    })
    controller = live
    const patience = new Promise((resolve) => setTimeout(resolve, PATIENCE))
    void live.intro(
      Promise.race([document.fonts.ready, patience]),
      performance.now() > LATE,
    )
    return () => {
      clearTimeout(quiet)
      live.destroy()
    }
  })
</script>

<svelte:window onkeydown={keys} onwheel={wheel} />

<svelte:head>
  <noscript>
    <style>
      [data-chrome] {
        animation: none !important;
      }
    </style>
  </noscript>
</svelte:head>

{#snippet film_toggle()}
  <Toggle {open} onclick={flip} bind:element={toggle} />
{/snippet}

<div
  class="site"
  bind:this={site}
  bind:clientWidth={width}
  bind:clientHeight={height}
  data-index={open ? 'open' : undefined}
  style:--pan={pan.current}
>
  <div class="body" bind:this={body}>
    <Film
      bind:this={film}
      bind:element={strip}
      {frames}
      {frame}
      {open}
      onchoose={(target) => void choose(target)}
    />
    <div class="frame" bind:this={hole}>
      <div class="reel" bind:this={reel} inert={open}>
        {@render children()}
      </div>
    </div>
    <Plate glazed={open} />
  </div>

  <!-- The film's fade at the screen's top and bottom: over the film's column only. -->
  <div class="veil" bind:this={veil} aria-hidden="true"></div>

  <Intro bind:this={intro} />

  <div class="band top" bind:this={header} data-chrome data-rise="-10">
    <div class="seat">
      <Header home={frames[0].path} actions={film_toggle} />
    </div>
  </div>

  <div class="lens" bind:this={lens}>
    <div
      class="k"
      bind:this={k}
      data-chrome
      data-rise="-10"
      aria-hidden="true"
    >
      <Card {frames} {shown} />
    </div>
    <div
      class="ledger"
      bind:this={ledger}
      data-chrome
      data-rise="-10"
      aria-hidden="true"
    >
      <Ledger facts={shown.facts} />
    </div>
  </div>

  <Margins {frames} {gated} {open} onstep={step} />

  <div class="band bottom" bind:this={footer} data-chrome data-rise="10">
    <div class="seat"><Footer /></div>
    <!-- The map of the plate, centred in the band where it is wide enough. -->
    <div class="map"><Hint pan={pan.current} {range} onpan={slide} /></div>
  </div>
</div>

<style>
  /*
    Everything is placed in plate units. --u is pixels per unit at the gate:
    the plate fills 85% of the height, or the K space and the hole (238
    units) fill 92% of the width, whichever is smaller. The plate's point
    (243, 80) sits at the centre of the screen. geometry.ts uses the same
    numbers for the controller.

    Colours are inverted from the page around it: an ink ground, a paper
    plate, and an ink hole where the page is printed in paper.
  */
  .site {
    --u: min(85cqh / 160, 92cqw / 238);
    /*
      The header and footer's dark, a step warmer and lighter than the ink
      that shows through the plate, so the bands read as one machine, apart
      from the reel.
    */
    --slab: color-mix(in oklab, var(--ink) 91%, var(--paper));
    /* The controller's curves (motion.ts), for the transitions CSS runs. */
    --respond: cubic-bezier(0.2, 0.9, 0.3, 1);
    --settle: cubic-bezier(0.2, 0.9, 0.35, 1);
    position: fixed;
    inset: 0;
    container: aperture / size;
    overflow: hidden;
    background: var(--ink);
    color: var(--on-ink);
  }

  /* In the index, a dot grid on the ground: seen through the cuts and around the film. */
  .site::before {
    content: '';
    position: absolute;
    inset: 0;
    background: radial-gradient(
        circle,
        color-mix(in oklab, var(--paper) 9%, transparent) 1px,
        transparent 1.5px
      )
      50% 50% / 22px 22px;
    opacity: 0;
    pointer-events: none;
    transition: opacity 0.6s var(--respond);
    will-change: opacity;
  }

  .site[data-index]::before {
    opacity: 1;
  }

  /*
    The body and the K space's layer scale as wholes, each on a layer of its
    own, so the plate and the film are painted once and moved, never
    repainted frame by frame. The page moves on a layer too, and the hole
    fades on one as it hands over to the page's frame.
  */
  .body,
  .lens {
    position: absolute;
    inset: 0;
    /*
      The pan, on CSS's own translate, apart from the transform the
      controller animates, so neither clears the other.
    */
    translate: calc(var(--pan, 0) * -1 * var(--u)) 0;
    will-change: transform, translate;
  }

  .lens {
    pointer-events: none;
  }

  /* The hole's bounding box, x 198 to 362 and y 12 to 148; the plate covers its pointed corners. */
  .frame {
    position: absolute;
    left: calc(50cqw - 45 * var(--u));
    top: calc(50cqh - 68 * var(--u));
    width: calc(164 * var(--u));
    height: calc(136 * var(--u));
    overflow: hidden;
    will-change: opacity;
  }

  .reel {
    position: absolute;
    inset: 0;
    display: flex;
    flex-direction: column;
    justify-content: center;
    /* Clear of the hole's point on the left, which is widest at mid-height. */
    padding: calc(20 * var(--u)) calc(12 * var(--u)) calc(20 * var(--u))
      calc(40 * var(--u));
    background: var(--ink);
    color: var(--on-ink);
    will-change: transform;
  }

  /*
    The veil: the ground's ink over the film's column at the top and bottom
    of the screen, so the film runs on out of view. Sized for the film at
    the gate; the controller scales it across with the film and fades it in
    once the plate is clear of the screen's edges.
  */
  .veil {
    position: absolute;
    inset-block: 0;
    left: calc(50% - (112 + 0.5) * var(--u));
    width: calc((224 + 1) * var(--u));
    background: linear-gradient(
      var(--ink),
      transparent 24%,
      transparent 76%,
      var(--ink)
    );
    visibility: hidden;
    pointer-events: none;
    will-change: transform, opacity;
  }

  /* The K's negative space, x 136 to 192 and y 24 to 136. */
  .k {
    position: absolute;
    left: calc(50cqw - 107 * var(--u));
    top: calc(50cqh - 56 * var(--u));
    width: calc(56 * var(--u));
    height: calc(112 * var(--u));
    overflow: hidden;
  }

  /* The E's arms, from x 54, over the plate's full height. */
  .ledger {
    position: absolute;
    left: calc(50cqw - 189 * var(--u));
    top: calc(50cqh - 80 * var(--u));
    width: calc(64 * var(--u));
    height: calc(160 * var(--u));
  }

  /*
    The collapsed header and footer: the original site's masthead and
    colophon, each centred in its band above and below the plate. In the
    index their slabs clear, and the film runs on under them, as through a
    projector's body.
  */
  .band {
    position: absolute;
    inset-inline: 0;
    z-index: 1;
    display: flex;
    flex-direction: column;
    background-color: var(--slab);
    transition: background-color 0.6s var(--respond);
  }

  /* The band paints the slab, so it can clear in the index. */
  .band :global(.slab) {
    background: transparent;
  }

  .site[data-index] .band {
    background-color: transparent;
  }

  .seat {
    flex: 1;
    display: flex;
    align-items: center;
    min-height: 0;
  }

  /* Each band reaches a pixel over the plate's edge, so no ink seam shows between them. */
  .top {
    top: 0;
    height: calc(50cqh - 80 * var(--u) + 1px);
  }

  .bottom {
    top: calc(50cqh + 80 * var(--u) - 1px);
    bottom: 0;
  }

  .map {
    position: absolute;
    top: 50%;
    left: 50%;
    translate: -50% -50%;
    display: none;
  }

  @media (width >= 64rem) {
    .map {
      display: block;
    }
  }

  /* Before the script, the chrome waits; if it never comes, it shows. */
  [data-chrome] {
    animation: aperture-reveal 0.4s 5s both;
  }

  .site:global(.is-live) [data-chrome] {
    animation: none;
  }

  @keyframes aperture-reveal {
    from {
      visibility: hidden;
      opacity: 0;
    }
  }
</style>

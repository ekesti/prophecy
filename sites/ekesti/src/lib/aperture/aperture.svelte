<!--
  @component
  The aperture site. The Full plate holds 7.5–92.5% of the screen's height
  for good, in paper on an ink ground; the header and footer live collapsed
  in the ink bands above and below it, the page lives in the hole, the K's
  paper carries the frame's slip and status, and the E's ink its name,
  count, facts and ticket.
  Laid out by CSS alone, so it stands without script; the controller
  (motion/controller.ts) adds the intro, the film between frames, and the index,
  where the reel steps back and the film runs through the hole to choose a
  frame from.
-->
<script lang="ts">
  import { goto } from '$app/navigation'
  import { onMount, tick, type Snippet } from 'svelte'
  import type { Attachment } from 'svelte/attachments'
  import { cubicInOut, cubicOut } from 'svelte/easing'
  import { on } from 'svelte/events'
  import { Tween, prefersReducedMotion } from 'svelte/motion'

  import Footer from '#lib/station/footer.svelte'
  import Header from '#lib/station/header.svelte'

  import Backdrop, { SCENES } from './backdrop/backdrop.svelte'
  import Margins from './controls/margins.svelte'
  import Minimap from './controls/minimap.svelte'
  import Toggle from './controls/toggle.svelte'
  import Intro from './entrance/intro.svelte'
  import { ready } from './entrance/ready.ts'
  import type { Frame } from './frames/frames.ts'
  import type { Gate } from './frames/projector.ts'
  import type { Aperture } from './motion/controller.ts'
  import E from './plate/e.svelte'
  import Film from './plate/film.svelte'
  import { type Stage, pan_range, stage_pan } from './plate/geometry.ts'
  import K from './plate/k.svelte'
  import Plate from './plate/plate.svelte'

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
   * milliseconds.
   */
  const WHEEL_QUIET = 140
  /**
   * Minimum gap before an accelerating same-direction wheel stream counts
   * as a fresh swipe rather than the ramp-up of the current one, in ms.
   */
  const WHEEL_REARM = 180
  /**
   * The intro waits for the page's faces and its scene's images, so the
   * first lines land in their own face, but no longer than this, in
   * milliseconds.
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
  let e: HTMLDivElement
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
   * The frame in the gate, named in the K: it changes as the frame arrives,
   * not when the film sets off.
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
  let gesture = { sum: 0, spent: false, sign: 0, trough: 0, at: 0 }
  let quiet: ReturnType<typeof setTimeout> | undefined

  /**
   * The screen's size, for the plate's pan range.
   */
  let width = $state(0)
  let height = $state(0)
  /**
   * The plate's pan at the gate, in plate units from its resting place: the
   * footer's map slides it sideways to show the rest of the mark.
   */
  let stage: Stage = $state('center')
  const pan = new Tween(0, { duration: 420, easing: cubicOut })
  const range = $derived(pan_range(width, height))
  let returning = false

  const at = $derived(frames.indexOf(frame))
  const shown = $derived(open ? frames[gated] : frame)
  const immersive = $derived(shown.scene !== 'none')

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

  /**
   * Pans the plate to one of the three minimap stages. The index has its
   * own camera: no panning there.
   */
  function slide(next: Stage): void {
    if (open || returning || next === stage) {
      return
    }
    stage = next
    const duration = prefersReducedMotion.current ? 0 : 420
    void pan.set(stage_pan(next, range), { duration, easing: cubicOut })
  }

  /**
   * The index opens from the K and the E: a panned plate slides home first.
   */
  async function show(): Promise<void> {
    if (returning) {
      return
    }
    if (stage !== 'center') {
      returning = true
      stage = 'center'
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
   * Non-passive wheel listener so `preventDefault` keeps browsers from
   * latching trackpad gestures onto the fixed viewport.
   */
  const listen_wheel: Attachment<HTMLElement> = () =>
    on(window, 'wheel', wheel, { passive: false })

  function reset_gesture(): void {
    gesture = { sum: 0, spent: false, sign: 0, trough: 0, at: 0 }
  }

  /**
   * In the index, one step a gesture runs the film one frame. Re-arms when
   * the wheel rests, reverses direction, or accelerates again after
   * decaying during trackpad inertia.
   */
  function wheel(event: WheelEvent): void {
    if (!open) {
      return
    }
    event.preventDefault()
    if (pulling) {
      return
    }
    clearTimeout(quiet)
    quiet = setTimeout(reset_gesture, WHEEL_QUIET)
    if (rearm(event.deltaY)) {
      reset_gesture()
    }
    spend(event.deltaY)
  }

  function rearm(delta: number): boolean {
    if (!gesture.spent) {
      return false
    }
    const size = Math.abs(delta)
    if (delta * gesture.sign < 0) {
      return size >= 4
    }
    gesture.trough = Math.min(gesture.trough, size)
    return (
      performance.now() - gesture.at > WHEEL_REARM &&
      size > gesture.trough * 2 + 4
    )
  }

  function spend(delta: number): void {
    if (gesture.spent) {
      return
    }
    gesture.sum += delta
    if (Math.abs(gesture.sum) < WHEEL_STEP) {
      return
    }
    const direction = gesture.sum > 0 ? 1 : -1
    gesture = {
      sum: 0,
      spent: true,
      sign: direction,
      trough: Math.abs(delta),
      at: performance.now(),
    }
    step(direction)
  }

  // Keep the plate locked to its stage when the viewport resizes.
  $effect(() => {
    const target = stage_pan(stage, range)
    if (!returning && target !== pan.target) {
      void pan.set(target, { duration: 0 })
    }
  })

  /*
    The first load. The server's page already shows the Lead and its loader
    (entrance/intro.svelte, CSS alone). From here two things run at once: the wait
    for what the page needs (entrance/ready.ts), and the fetch of the controller,
    which brings GSAP in a chunk of its own, kept out of the first bundle.
    The plate expands once both are in.
  */
  onMount(() => {
    const patience = new Promise((resolve) => setTimeout(resolve, PATIENCE))
    const needed = Promise.race([
      ready(site, SCENES[frame.scene]),
      patience,
    ])
    let gone = false
    void import('./motion/controller.ts').then(({ Aperture }) => {
      if (gone || !strip) {
        return
      }
      controller = new Aperture({
        site,
        body,
        lens,
        hole,
        reel,
        strip,
        veil,
        chrome: [header, k, e, footer],
        intro: intro.parts(),
      })
      void controller.intro(needed, performance.now() > LATE)
    })
    return () => {
      gone = true
      clearTimeout(quiet)
      controller?.destroy()
    }
  })
</script>

<svelte:window onkeydown={keys} />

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

{#snippet plate_map()}
  <Minimap pan={pan.current} {stage} {range} plain={open} onstage={slide} />
{/snippet}

<div
  class="site"
  {@attach listen_wheel}
  bind:this={site}
  bind:clientWidth={width}
  bind:clientHeight={height}
  data-index={open ? 'open' : undefined}
  data-immersive={immersive ? '' : undefined}
  style:--pan={pan.current}
  style:--vermilion={shown.accent.on_paper}
  style:--vermilion-on-ink={shown.accent.on_ink}
>
  <Backdrop scene={shown.scene} />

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
    <Plate glazed={open || immersive} />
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
      <K {shown} />
    </div>
    <div
      class="e"
      bind:this={e}
      data-chrome
      data-rise="-10"
      aria-hidden="true"
    >
      <E {shown} />
    </div>
  </div>

  <Margins {frames} {gated} {open} onstep={step} />

  <div class="band bottom" bind:this={footer} data-chrome data-rise="10">
    <div class="seat"><Footer end={plate_map} /></div>
  </div>
</div>

<style>
  /*
    Everything is placed in plate units. --u is pixels per unit at the gate:
    the plate fills 85% of the height, or the K and the hole (238
    units) fill 92% of the width, whichever is smaller. The plate's point
    (243, 80) sits at the centre of the screen. plate/geometry.ts uses the same
    numbers for the controller.

    Colours are inverted from the page around it: an ink ground, a paper
    plate, and an ink hole where the page is printed in paper.
  */
  .site {
    --u: min(85cqh / 160, 92cqw / 238);
    /* The header and footer share the ground's ink so the plate sits seamlessly on it. */
    --slab: var(--ink);
    /* The controller's curves (motion/motion.ts), for the transitions CSS runs. */
    --respond: cubic-bezier(0.2, 0.9, 0.3, 1);
    --settle: cubic-bezier(0.2, 0.9, 0.35, 1);
    position: fixed;
    inset: 0;
    container: aperture / size;
    overflow: hidden;
    background: var(--ink);
    color: var(--on-ink);
    transition:
      --vermilion 0.7s var(--respond),
      --vermilion-on-ink 0.7s var(--respond);
  }

  @media (prefers-reduced-motion: reduce) {
    .site {
      transition-duration: 0s;
    }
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
    The body and the K and E's layer scale as wholes, each on a layer of its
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

  /* The page lays itself out to the hole's shape (plate/page.svelte). */
  .reel {
    position: absolute;
    inset: 0;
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

  /*
    The K: the paper between the E and the hole, x 124 to 252 and y 12 to
    148, its right edge the hole's chevron.
  */
  .k {
    position: absolute;
    left: calc(50cqw - 119 * var(--u));
    top: calc(50cqh - 68 * var(--u));
    width: calc(128 * var(--u));
    height: calc(136 * var(--u));
    overflow: hidden;
  }

  /* The E: the ink letter, x 12 to 124 and y 12 to 148. */
  .e {
    position: absolute;
    left: calc(50cqw - 231 * var(--u));
    top: calc(50cqh - 68 * var(--u));
    width: calc(112 * var(--u));
    height: calc(136 * var(--u));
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

  .site[data-index] .band,
  .site[data-immersive] .band {
    background-color: transparent;
  }

  .seat {
    flex: 1;
    display: flex;
    align-items: center;
    min-height: 0;
  }

  /* Each band meets the plate's top and bottom tangent edges cleanly. */
  .top {
    top: 0;
    height: calc(50cqh - 80 * var(--u));
  }

  .bottom {
    top: calc(50cqh + 80 * var(--u));
    bottom: 0;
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

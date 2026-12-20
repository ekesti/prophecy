<!--
  @component
  The aperture site. The Full plate holds 7.5–92.5% of the screen's height,
  in paper on an ink ground; the header and footer live collapsed
  in the ink bands above and below it, the page lives in the hole, the K's
  paper carries the frame's panel, and the E's ink its word and facts.
  Laid out by CSS alone, so it stands without script; the controller
  (motion/controller.ts) adds the intro, the film between frames, the step
  back, where the plate shows whole with room around it, and the index,
  where the plate steps back and the film runs through the hole to choose
  a frame from.
-->
<script lang="ts">
  import { goto } from '$app/navigation'
  import { onMount, tick, untrack, type Snippet } from 'svelte'
  import type { Attachment } from 'svelte/attachments'
  import { on } from 'svelte/events'

  import Footer from '#lib/station/footer.svelte'
  import Header from '#lib/station/header.svelte'

  import Around from './around/around.svelte'
  import Backdrop from './backdrop/backdrop.svelte'
  import { scene_images } from './backdrop/scenes.ts'
  import Margins from './controls/margins.svelte'
  import Viewfinder from './controls/viewfinder.svelte'
  import { WheelSteps } from './controls/wheel.ts'
  import Intro from './entrance/intro.svelte'
  import { ready } from './entrance/ready.ts'
  import type { Frame, Leaders } from './frames/frames.ts'
  import type { Gate } from './frames/projector.ts'
  import type { View } from './motion/camera.ts'
  import type { Aperture } from './motion/controller.ts'
  import { desktop_effects } from './motion/effects.ts'
  import E from './plate/e.svelte'
  import Film from './plate/film.svelte'
  import { PHONE_MARGIN } from './plate/geometry.ts'
  import K from './plate/k.svelte'
  import Plate from './plate/plate.svelte'
  import { type CanvasSpec, create_surface } from './surface.svelte.ts'

  interface Props {
    /**
     * The frame on screen now.
     */
    frame: Frame
    /**
     * Every frame, in film order.
     */
    frames: readonly Frame[]
    /**
     * Head and tail film leaders shown past the first and last frames.
     */
    leaders: Leaders
    /**
     * Default step-back expanded canvas spec when a route does not provide
     * its own `expanded` snippet or `canvas` via `<Areas>`.
     */
    canvas?: CanvasSpec | null
    children: Snippet
  }

  let { frame, frames, leaders, canvas = null, children }: Props = $props()

  const surface = create_surface()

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
  let reel: HTMLElement
  let veil: HTMLDivElement
  let around: ReturnType<typeof Around>
  let header: HTMLDivElement
  let k: HTMLDivElement
  let e: HTMLDivElement
  let footer: HTMLDivElement
  let strip = $state<HTMLElement>()
  let finder: ReturnType<typeof Viewfinder>
  let intro: ReturnType<typeof Intro>
  let controller: Aperture | undefined

  let view = $state<View>('gate')
  const open = $derived(view === 'film')
  const at_gate = $derived(view === 'gate')

  $effect(() => {
    surface.view = view
  })
  let pending: View | undefined
  /**
   * The frame the film is running to while the index is open.
   */
  let cursor = 0
  /**
   * A frame is being pulled through: nothing else moves the reel.
   */
  let pulling = false
  /**
   * Navigations the film started itself, still under way: the film carries
   * those pages, so the projector leaves them alone.
   */
  let browsing = 0
  /**
   * The film's last navigation, settled or not.
   */
  let travel: Promise<void> = Promise.resolve()

  const at = $derived(
    Math.max(
      0,
      frames.findIndex((item) => item.section === frame.section),
    ),
  )
  const immersive = $derived(frame.scene !== 'none')
  const owned = $derived(surface.section === frame.section)
  const active_k = $derived(owned ? surface.k : undefined)
  const active_lead = $derived(owned ? surface.lead : undefined)
  const active_expanded = $derived(owned ? surface.expanded : undefined)
  const active_canvas = $derived(
    owned && surface.canvas !== undefined ? surface.canvas : canvas,
  )

  /**
   * What the projector moves between pages: in the gate the film advances
   * through the hole; in the canvas it threads the film, auto-glides to the
   * target frame with scroll locked, commits the route, and returns to the
   * canvas; in the index it closes back to the canvas.
   */
  export const gate: Gate = {
    advance(direction, updated, target) {
      if (!controller) {
        return
      }
      if (browsing) {
        controller.roll_frame(direction, updated)
        return
      }
      if (open) {
        select('canvas')
        return
      }
      if (view === 'canvas') {
        return relay(target, direction, updated)
      }
      controller.advance(direction, updated)
    },
  }

  async function relay(
    target: Frame,
    direction: 1 | -1,
    updated: Promise<unknown>,
  ): Promise<void> {
    if (!controller || pulling) {
      return
    }
    const index = frames.findIndex(
      (item) => item.section === target.section,
    )
    pulling = true
    cursor = at
    view = 'film'
    finder.focus('film')
    try {
      await controller.relay_in(index - at, () => {
        cursor = index
      })
      controller.roll_frame(direction, updated)
      void finish_relay(updated)
    } catch {
      pulling = false
    }
  }

  async function finish_relay(updated: Promise<unknown>): Promise<void> {
    try {
      await updated.catch(() => undefined)
      await tick()
      await new Promise((resolve) => setTimeout(resolve, 140))
      view = 'canvas'
      finder.focus('canvas')
      await controller?.view('canvas', 1.15)
    } finally {
      pulling = false
    }
  }

  function select(next: View): void {
    if (pulling) {
      return
    }
    if (pending) {
      pending = next
      return
    }
    if (open && cursor !== at) {
      pending = next
      void arrive()
      return
    }
    apply_view(next)
  }

  function apply_view(next: View): void {
    if (next === view) {
      return
    }
    cursor = at
    view = next
    finder.focus(next)
    void controller?.view(next)
  }

  /**
   * Makes the frame the film is running to the page, if it is not yet.
   */
  async function arrive(): Promise<void> {
    await browse(cursor)
    if (pending) {
      apply_view(pending)
      pending = undefined
    }
  }

  /**
   * Makes the frame at `index` the page, as the film runs to it: the route
   * and everything on it follow the film, without a history entry for each
   * frame passed.
   */
  function browse(index: number): Promise<void> {
    const target = frames[index]
    if (target.section === frame.section) {
      return travel
    }
    browsing += 1
    travel = goto(target.path, {
      replace: true,
      reset: false,
    })
      .catch(() => undefined)
      .finally(() => {
        browsing -= 1
      })
    return travel
  }

  /*
    When the page changes under the open film, the film is laid out from
    the new page: it keeps its place on screen, in the same flush as the
    page's own update, before anything is painted.
  */
  $effect(() => {
    const now = at
    untrack(() => {
      if (open) {
        controller?.rebase(cursor - now)
      }
    })
  })

  function zoom(): void {
    select(at_gate ? 'canvas' : 'gate')
  }

  function in_reel(index: number): boolean {
    return index >= 0 && index < frames.length
  }

  /**
   * Runs the film one frame on in the index, and the frame becomes the page
   * as it arrives; past either end the film gives and springs back.
   */
  function step(direction: 1 | -1): void {
    if (!can_scroll()) {
      return
    }
    const next = cursor + direction
    if (!in_reel(next)) {
      controller?.bump(direction)
      return
    }
    cursor = next
    void controller?.glide(next - at, () => {
      void browse(next)
    })
  }

  /**
   * A frame chosen in the index: the film runs to it, its page comes in
   * behind its frame, and the index closes on it.
   */
  async function choose(target: Frame): Promise<void> {
    if (pulling || !controller) {
      return
    }
    const index = frames.findIndex(
      (item) => item.section === target.section,
    )
    pulling = true
    cursor = index
    try {
      await controller.glide(index - at)
      await browse(index)
      await tick()
    } finally {
      pulling = false
    }
    select('canvas')
  }

  const KEYS: Record<string, () => void> = {
    Enter: () => void choose(frames[cursor]),
    Escape: () => select('canvas'),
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

  /**
   * Vertical touch-swipe listener for stepping the 35 mm film strip on
   * phones when the film index is open.
   */
  const listen_touch: Attachment<HTMLElement> = (node) => {
    let start_y: number | null = null
    let stepped = false
    const on_start = (event: TouchEvent): void => {
      if (!open || event.touches.length !== 1) {
        start_y = null
        return
      }
      start_y = event.touches[0].clientY
      stepped = false
    }
    const on_move = (event: TouchEvent): void => {
      if (start_y === null || stepped) {
        return
      }
      const dy = event.touches[0].clientY - start_y
      if (Math.abs(dy) < 34) {
        return
      }
      event.preventDefault()
      stepped = true
      flick(dy)
    }
    const flick = (dy: number): void => {
      if (open) {
        step(dy < 0 ? 1 : -1)
      }
    }
    const on_end = (): void => {
      start_y = null
      stepped = false
    }
    const offs = [
      on(node, 'touchstart', on_start, { passive: true }),
      on(node, 'touchmove', on_move, { passive: false }),
      on(node, 'touchend', on_end, { passive: true }),
      on(node, 'touchcancel', on_end, { passive: true }),
    ]
    return () => {
      for (const off of offs) {
        off()
      }
    }
  }

  const steps = new WheelSteps(step)

  /**
   * In the index, the wheel runs the film a frame a gesture.
   */
  function wheel(event: WheelEvent): void {
    if (!open) {
      return
    }
    event.preventDefault()
    steps.feed(event.deltaY, event.timeStamp, can_scroll())
  }

  function can_scroll(): boolean {
    return (
      !pulling && !pending && !browsing && controller?.film_ready === true
    )
  }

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
      ready(site, scene_images(frame.scene, desktop_effects.current)),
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
        around,
      })
      void controller.intro(needed, performance.now() > LATE)
    })
    return () => {
      gone = true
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

{#snippet actions()}
  <Viewfinder bind:this={finder} {view} onselect={select} />
{/snippet}

<div
  class="site"
  class:light={!desktop_effects.current}
  {@attach listen_wheel}
  {@attach listen_touch}
  bind:this={site}
  style:--phone-margin="{PHONE_MARGIN}px"
  style:--vermilion={frame.accent.on_paper}
  style:--vermilion-on-ink={frame.accent.on_ink}
>
  <a class="skip-link" href="#main-content">Skip to content</a>

  <Backdrop scene={frame.scene} />

  <div class="body" bind:this={body}>
    <Film
      bind:element={strip}
      {frames}
      {frame}
      {open}
      onchoose={(target) => void choose(target)}
    />
    <div class="frame" bind:this={hole}>
      <main
        class="reel"
        id="main-content"
        tabindex="-1"
        bind:this={reel}
        inert={!at_gate}
      >
        {@render children()}
      </main>
      <!--
        In the index the page in the hole is the film's frame in the gate,
        over its own hollow cel: choosing it closes the index on it.
      -->
      {#if open}
        <button
          class="pick"
          type="button"
          tabindex="-1"
          aria-label={`${frame.number} ${frame.name}`}
          onclick={() => void choose(frames[cursor])}
        ></button>
      {/if}
    </div>
    <Plate
      glazed={open || immersive}
      clear={immersive}
      onzoom={view === 'canvas' ? zoom : undefined}
    />
  </div>

  <!-- The film's fade at the screen's top and bottom: over the film's column only. -->
  <div class="veil" bind:this={veil} aria-hidden="true"></div>

  <Intro bind:this={intro} />

  <div class="band top" bind:this={header} data-chrome data-rise="-10">
    <div class="seat">
      <Header home={frames[0].path} {actions} />
    </div>
  </div>

  <div class="lens" bind:this={lens}>
    <div
      class="k"
      bind:this={k}
      data-roll-panel
      data-chrome
      data-rise="-10"
      inert={!at_gate}
      aria-hidden={active_k ? !at_gate || undefined : true}
    >
      <div class="k-inner">
        {#if active_k}
          {@render active_k({
            frame,
            active: at_gate,
            open,
            back: !at_gate,
            zoom,
          })}
        {:else}
          <K shown={frame} />
        {/if}
      </div>
    </div>
    <div
      class="e"
      bind:this={e}
      data-chrome
      data-rise="-10"
      inert={!at_gate}
      aria-hidden={active_lead ? !at_gate || undefined : true}
    >
      {#if active_lead}
        {@render active_lead({ frame, active: at_gate })}
      {:else}
        <E shown={frame} canvas={view === 'canvas'} />
      {/if}
    </div>
  </div>

  <Around
    bind:this={around}
    shown={view === 'canvas'}
    expanded={active_expanded}
    canvas={active_canvas}
  />

  <Margins {frames} {leaders} gated={at} {open} onstep={step} />

  <div class="band bottom" bind:this={footer} data-chrome data-rise="10">
    <div class="seat"><Footer /></div>
  </div>
</div>

<style>
  /*
    Everything is placed in plate units. --u is pixels per unit at the gate:
    the plate fills 85% of the height, or the K and the hole (238 units)
    fill 92% of the width, whichever is smaller. The plate's point (243, 80)
    sits at the centre of the screen, so its left edge is at --ox.
    plate/geometry.ts uses the same numbers for the controller.

    Colours are inverted from the page around it: an ink ground, a paper
    plate, and an ink hole where the page is printed in paper.
  */
  .site {
    --room: max(1px, 100cqh - 2 * var(--band, 0px));
    --u: min(85cqh / 160, 92cqw / 238, var(--room) / 160);
    --ox: calc(50cqw - 243 * var(--u));
    --rest-rot: 0deg;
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

  /* On portrait phones, turn the resting gate 90° clockwise so K + E fill the screen. */
  @media (height < 580px) {
    .site {
      --band: 44px;
    }
  }

  @media (width < 680px) {
    .site {
      --band: clamp(44px, 10cqh - 12px, 60px);
    }
  }

  @media (width < 680px) and (max-aspect-ratio: 20/23) {
    .site {
      --span: max(1px, 100cqw - 2 * var(--phone-margin));
      --u: min(var(--span) / 160, var(--room) / 256);
      --rest-rot: 90deg;
    }

    .reel,
    .lens {
      --portrait-gate: var(--gate-progress, 1);
      --plate-rot: calc(90deg * var(--portrait-gate));
      --lettering: clamp(
        0,
        (abs(var(--portrait-gate) - 0.5) - 0.18) * 4,
        1
      );
    }
  }

  .site.light {
    transition: none;
  }

  .skip-link {
    position: fixed;
    top: 0.75rem;
    left: 0.75rem;
    z-index: 100;
    width: 1px;
    height: 1px;
    padding: 0;
    margin: 0;
    overflow: hidden;
    clip-path: inset(50%);
    white-space: nowrap;
    pointer-events: none;
  }

  .skip-link:is(:focus, :focus-visible) {
    width: auto;
    height: auto;
    padding: 0.5rem 0.9rem;
    overflow: visible;
    clip-path: none;
    pointer-events: auto;
    border-radius: 999px;
    background: var(--paper);
    color: var(--ink);
    font: 600 0.8125rem / 1 var(--grotesk);
    letter-spacing: 0.04em;
    text-decoration: none;
    outline: 2px solid var(--vermilion-on-ink);
    outline-offset: 2px;
    box-shadow: 0 4px 16px color-mix(in oklab, var(--ink) 45%, transparent);
  }

  .site.light:not([data-film]) :global(:is(.strip, .margins)),
  .site.light:not([data-film]) .veil,
  .site.light:not([data-film])::before {
    display: none;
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
    /* With the film, as the controller runs it in and out. */
    opacity: var(--film, 0);
    pointer-events: none;
    will-change: opacity;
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
    transform: rotate(var(--rest-rot, 0deg));
    will-change: transform;
  }

  .lens {
    pointer-events: none;
  }

  /* The hole's bounding box, x 198 to 362 and y 12 to 148; the plate covers its pointed corners. */
  .frame {
    position: absolute;
    left: calc(var(--ox) + 198 * var(--u));
    top: calc(50cqh - 68 * var(--u));
    width: calc(164 * var(--u));
    height: calc(136 * var(--u));
    overflow: hidden;
    background: var(--ink);
    will-change: opacity;
  }

  /* The frame in the gate, as a key over the page while the film is in. */
  .pick {
    position: absolute;
    inset: 0;
    z-index: 1;
    padding: 0;
    border: 0;
    background: transparent;
    cursor: pointer;
  }

  /* The page lays itself out to the hole's shape, counter-rotated so it stays upright. */
  .reel {
    position: absolute;
    left: 50%;
    top: 50%;
    width: 100%;
    height: 100%;
    translate: -50% -50%;
    rotate: calc(-1 * var(--plate-rot, 0deg));
    background: var(--ink);
    color: var(--on-ink);
    will-change: transform;
  }

  .reel:focus {
    outline: none;
  }

  /*
    The veil: the ground's ink over the film's column at the top and bottom
    of the screen, so the film runs on out of view. Drawn at the gate's
    scale around the screen's centre; the controller scales it across with
    the plate and moves it over the film's column, x 280.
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
    left: calc(var(--ox) + 124 * var(--u));
    top: calc(50cqh - 68 * var(--u));
    width: calc(128 * var(--u));
    height: calc(136 * var(--u));
    overflow: hidden;
  }

  .k-inner {
    position: absolute;
    left: 50%;
    top: 50%;
    width: calc(128 * var(--u));
    height: calc(136 * var(--u));
    translate: -50% -50%;
    opacity: var(--lettering, 1);
  }

  @media (width < 680px) and (max-aspect-ratio: 20/23) {
    .site:not([data-back]) .reel {
      width: calc(136 * var(--u));
      height: calc(164 * var(--u));
    }

    .site:not([data-back]) .k {
      overflow: visible;
    }

    .site:not([data-back]) .k-inner {
      --panel-top: calc(6 * var(--u));
      --panel-height: calc(60 * var(--u));
      --column-gap: calc(8 * var(--u));
      --second-column: calc(50% + var(--column-gap) / 2);
      width: calc(136 * var(--u));
      height: calc(128 * var(--u));
      rotate: -90deg;
    }

    .e {
      opacity: calc(var(--lettering, 1) * (1 - var(--film, 0)));
    }
  }

  /* The E: the ink letter, x 12 to 124 and y 12 to 148. */
  .e {
    position: absolute;
    left: calc(var(--ox) + 12 * var(--u));
    top: calc(50cqh - 68 * var(--u));
    width: calc(112 * var(--u));
    height: calc(136 * var(--u));
  }

  /*
    The collapsed header and footer: the original site's masthead and
    colophon, each centred in its band above and below the plate, with no
    slab of their own: the ground, and in the index the film, run on under
    them.
  */
  .band {
    position: absolute;
    inset-inline: 0;
    z-index: 1;
    display: flex;
    flex-direction: column;
  }

  /* No slab behind the header or footer: they sit straight on the ground. */
  .band :global(.slab) {
    background: transparent;
  }

  .seat {
    flex: 1;
    display: flex;
    align-items: center;
    min-height: 0;
  }

  /* Each band meets the plate's edges on wide screens, capped on portrait so bars stay pinned. */
  .top {
    top: 0;
    height: min(calc(50cqh - 80 * var(--u)), 76px);
  }

  .bottom {
    bottom: 0;
    height: min(calc(50cqh - 80 * var(--u)), 76px);
  }

  @media (width < 680px), (height < 580px) {
    .top,
    .bottom {
      height: var(--band);
    }

    .band::before {
      content: '';
      position: absolute;
      inset: 0 0 -30%;
      z-index: -1;
      pointer-events: none;
      opacity: 0;
      background: linear-gradient(
        color-mix(in oklab, var(--ink) 94%, transparent),
        color-mix(in oklab, var(--ink) 78%, transparent) 45%,
        transparent
      );
    }

    .bottom::before {
      inset: -30% 0 0;
      scale: 1 -1;
    }

    .bottom :global(.slab) {
      color: color-mix(in oklab, var(--paper) 62%, var(--ink));
    }

    .band :global(.slab) {
      height: var(--band);
      padding-inline: calc(var(--phone-margin) - var(--margin));
    }
  }

  @media (width < 680px) and (max-aspect-ratio: 20/23) {
    .site:not([data-back]) .band::before {
      opacity: 1;
    }

    .site:not([data-back]) .bottom :global(.slab) {
      color: color-mix(in oklab, var(--paper) 82%, var(--ink));
    }

    @media (prefers-reduced-motion: no-preference) {
      .band::before {
        transition: opacity 180ms var(--respond);
      }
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

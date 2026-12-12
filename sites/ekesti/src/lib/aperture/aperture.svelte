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
  import { SCENES } from './backdrop/scenes.ts'
  import Margins from './controls/margins.svelte'
  import Toggle from './controls/toggle.svelte'
  import { WheelSteps } from './controls/wheel.ts'
  import Zoom from './controls/zoom.svelte'
  import Intro from './entrance/intro.svelte'
  import { ready } from './entrance/ready.ts'
  import type { Frame } from './frames/frames.ts'
  import type { Gate } from './frames/projector.ts'
  import type { Aperture } from './motion/controller.ts'
  import E from './plate/e.svelte'
  import Film from './plate/film.svelte'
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
     * Default step-back expanded canvas spec when a route does not provide
     * its own `expanded` snippet or `canvas` via `<Areas>`.
     */
    canvas?: CanvasSpec | null
    children: Snippet
  }

  let { frame, frames, canvas = null, children }: Props = $props()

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
  let reel: HTMLDivElement
  let veil: HTMLDivElement
  let around: ReturnType<typeof Around>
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
   * The index is open: the plate stepped back, the film in view.
   */
  let open = $state(false)
  /**
   * The plate stepped back from the gate, whole, with what is around it in
   * view. Opening the index steps back too, and closing it stays here. The
   * zoom key or the plate on the canvas brings it back to the gate.
   */
  let back = $state(false)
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
  /**
   * Navigations the film started itself, still under way: the film carries
   * those pages, so the projector leaves them alone.
   */
  let browsing = 0
  /**
   * The film's last navigation, settled or not.
   */
  let travel: Promise<void> = Promise.resolve()

  const at = $derived(frames.indexOf(frame))
  const shown = $derived(open ? frames[gated] : frame)
  const immersive = $derived(shown.scene !== 'none')
  const at_gate = $derived(!open && !back)
  const owned = $derived(surface.section === shown.section)
  const active_k = $derived(owned ? surface.k : undefined)
  const active_lead = $derived(owned ? surface.lead : undefined)
  const active_expanded = $derived(owned ? surface.expanded : undefined)
  const active_canvas = $derived(
    owned && surface.canvas !== undefined ? surface.canvas : canvas,
  )

  /**
   * What the projector moves between pages; in the index, navigation from
   * elsewhere closes it instead.
   */
  export const gate: Gate = {
    advance(direction, updated) {
      if (browsing || pulling) {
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
   * The index: the plate steps back, if it has not, and the film comes up
   * through the hole.
   */
  async function show(): Promise<void> {
    open = true
    back = true
    cursor = gated = at
    await tick()
    film.focus_neighbour()
    await controller?.view({ back, film: true })
  }

  /**
   * Out of the index: the film fades where it is, and the plate stays
   * stepped back. The frame the film was running to is already the page, or
   * becomes it first: leaving never goes back to where the index began.
   */
  async function close(): Promise<void> {
    if (strip?.contains(document.activeElement)) {
      toggle?.focus({ preventScroll: true })
    }
    await arrive()
    open = false
    await controller?.view({ back, film: false })
    cursor = gated = at
  }

  /**
   * Makes the frame the film is running to the page, if it is not yet.
   */
  async function arrive(): Promise<void> {
    if (cursor !== at) {
      gated = cursor
      await browse(cursor)
    }
  }

  /**
   * Makes the frame at `index` the page, as the film runs to it: the route
   * and everything on it follow the film, without a history entry for each
   * frame passed.
   */
  function browse(index: number): Promise<void> {
    const target = frames[index]
    if (target === frame) {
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

  /**
   * The zoom key: steps the plate back, or brings it up to the gate, taking
   * the index with it if it is open.
   */
  function zoom(): void {
    if (pulling) {
      return
    }
    back = !back
    if (open) {
      void close()
      return
    }
    void controller?.view({ back, film: false })
  }

  function flip(): void {
    if (!pulling) {
      void (open ? close() : show())
    }
  }

  /**
   * Runs the film one frame on in the index, and the frame becomes the page
   * as it arrives; past either end the film gives and springs back.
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
    const index = frames.indexOf(target)
    pulling = true
    cursor = index
    try {
      await controller.glide(index - at, () => {
        gated = index
      })
      await browse(index)
      await tick()
    } finally {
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

  const steps = new WheelSteps(step)

  /**
   * In the index, the wheel runs the film a frame a gesture.
   */
  function wheel(event: WheelEvent): void {
    if (!open) {
      return
    }
    event.preventDefault()
    if (!pulling) {
      steps.feed(event.deltaY)
    }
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
        around,
      })
      void controller.intro(needed, performance.now() > LATE)
    })
    return () => {
      gone = true
      steps.destroy()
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
  <Toggle {open} onclick={flip} bind:element={toggle} />
  <Zoom {back} onclick={zoom} />
{/snippet}

<div
  class="site"
  {@attach listen_wheel}
  bind:this={site}
  data-index={open ? 'open' : undefined}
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
      <div class="reel" bind:this={reel} inert={!at_gate}>
        {@render children()}
      </div>
      <!--
        In the index the page in the hole is the film's frame in the gate,
        over its own hollow cel: choosing it closes the index on it.
      -->
      {#if open}
        <button
          class="pick"
          type="button"
          tabindex="-1"
          aria-label={`${frames[gated].number} ${frames[gated].name}`}
          onclick={() => void choose(frames[cursor])}
        ></button>
      {/if}
    </div>
    <Plate
      glazed={open || immersive}
      clear={immersive}
      onzoom={back && !open ? zoom : undefined}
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
      data-chrome
      data-rise="-10"
      inert={!at_gate}
      aria-hidden={active_k ? !at_gate || undefined : true}
    >
      {#if active_k}
        {@render active_k({
          frame: shown,
          active: at_gate,
          open,
          back,
          zoom,
        })}
      {:else}
        <K {shown} />
      {/if}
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
        {@render active_lead({ frame: shown, active: at_gate })}
      {:else}
        <E {shown} />
      {/if}
    </div>
  </div>

  <Around
    bind:this={around}
    shown={back && !open}
    expanded={active_expanded}
    canvas={active_canvas}
  />

  <Margins {frames} {gated} {open} onstep={step} />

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
    --u: min(85cqh / 160, 92cqw / 238);
    --ox: calc(50cqw - 243 * var(--u));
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

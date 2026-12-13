import { gsap } from 'gsap'

import { Intro, type IntroParts } from '../entrance/play.ts'
import { FILM, pose } from '../plate/geometry.ts'
import {
  type Camera,
  type View,
  aim,
  fixed_canvas_reveal,
  plan,
} from './camera.ts'
import { desktop_effects } from './effects.ts'
import {
  EASE,
  TIMING,
  finished,
  lerp,
  prepare_motion,
  reduced_motion,
  smoothstep,
  zoom,
} from './motion.ts'
import { type Held, hold, release, roll } from './roll.ts'

/**
 * The parts the controller moves. The resting composition (plate, hole,
 * bands) is laid out by CSS alone; the controller only animates into it and
 * between frames.
 */
export interface Parts {
  /**
   * The fixed site: its size is the screen the poses are computed for.
   */
  site: HTMLElement
  /**
   * The plate, the hole and the film: scaled as one body.
   */
  body: HTMLElement
  /**
   * The K and the E, on a screen-sized layer of their own that moves with
   * the body.
   */
  lens: HTMLElement
  /**
   * The hole's box, which carries the page. In the index it rides with the
   * film, in the page's own hollow frame.
   */
  hole: HTMLElement
  /**
   * The page, inside the hole.
   */
  reel: HTMLElement
  /**
   * The film strip, running behind the plate, seen through its hole and
   * cuts: only in the index.
   */
  strip: HTMLElement
  /**
   * The film's fade at the screen's edges, over its column.
   */
  veil: HTMLElement
  /**
   * Everything that settles in after the plate. Each rises from its
   * `data-rise` offset, in pixels.
   */
  chrome: HTMLElement[]
  intro: IntroParts
  /**
   * What is around the plate: a layer laid out at the canvas's scale, moved
   * and scaled with the plate, and how much of it shows.
   */
  around: Around
}

/**
 * What is around the plate (around/around.svelte).
 */
export interface Around {
  /**
   * Scales the layer by `scale` about the screen's centre and moves it by
   * `x` and `y`, in pixels.
   */
  place(scale: number, x: number, y: number): void
  /**
   * Shows the pieces as far as the dial says, 0 none to 1 all.
   */
  reveal(around: number): void
}

/**
 * The gap between two frames on the film in the small slide, in plate
 * units.
 */
const FRAME_GAP = 8

/**
 * How far into a run the frame counts as arrived in the gate, as a share of
 * the run's time: on a quick-start curve it has mostly travelled by then.
 */
const ARRIVAL = 0.28

/**
 * The film's centre line in plate units: the hole's middle, x 198 to 362.
 */
const FILM_CENTRE = 280

/**
 * How far short of the gate the film starts as it threads in, and how far
 * past it runs out, in frames.
 */
const RUN_IN = 1.6

/**
 * How far the film gives past its first or last frame, in frames.
 */
const OVERSHOOT = 0.16

/**
 * The page's lines, which rise in one after another as the intro lands.
 */
const PAGE_LINES = 'h1, h2, p, li, [data-settle]'

/**
 * The figure inside the E hole, which develops in as the plate lands.
 */
const PAGE_FIGURES = '[data-figure]'

export class Aperture {
  readonly #parts: Parts
  readonly #intro: Intro
  /**
   * The small slide between pages.
   */
  #film: gsap.core.Timeline | undefined
  /**
   * The film view coming up, or going.
   */
  #shot: gsap.core.Timeline | undefined
  /**
   * The film's run in the index.
   */
  #glide: gsap.core.Animation | undefined
  /**
   * The frame's details rolling over.
   */
  #rolling: gsap.core.Timeline | undefined
  /**
   * Frames between the page's own and the one the film is running to, in
   * the index.
   */
  #offset = 0
  /**
   * Where the film is now, in frames from the page's own: the one value the
   * film is drawn from, so the run between frames, the threading in and
   * out, and a change of page under it never fight over the strip.
   */
  readonly #reel = { pos: 0 }
  /**
   * The camera: `p` how far the plate has stepped back from the gate, `f`
   * how far the film is in. 0 and 0 at the gate; stepped back, 1 and 0; the
   * index, 1 and 1.
   */
  readonly #camera: Camera = { p: 0, f: 0, a: 0, c: 0 }
  /**
   * How the film comes and goes: 1 threading in, up from below; -1 going,
   * fading where it is. It turns only from rest, so a run turned back
   * mid-way goes back the way it came.
   */
  #run_sign: 1 | -1 = 1

  constructor(parts: Parts) {
    this.#parts = parts
    this.#intro = new Intro(parts.intro, parts.site)
    prepare_motion()
    addEventListener('resize', this.#resize)
  }

  destroy(): void {
    removeEventListener('resize', this.#resize)
    this.#film?.progress(1)
    this.#shot?.kill()
    this.#glide?.kill()
    this.#rolling?.progress(1)
    this.#intro.end()
  }

  /**
   * The first load: the intro plays once `ready` settles, and the page and
   * the chrome settle in as the plate lands. Too late to be worth playing,
   * the composition is simply shown; with reduced motion, it is shown once
   * `ready` settles, without the move.
   */
  async intro(ready: Promise<unknown>, late: boolean): Promise<void> {
    this.#parts.site.classList.add('is-live')
    if (late) {
      this.#land()
      return
    }
    // Still, without the move: the mark waits as long, then simply lifts.
    if (reduced_motion()) {
      this.#intro.render()
      await this.#intro.loaded(ready)
      this.#land()
      return
    }
    gsap.set(
      [
        ...this.#parts.chrome,
        ...this.#page_lines(),
        ...this.#page_figures(),
      ],
      {
        autoAlpha: 0,
      },
    )
    await this.#intro.play(ready, () => this.#settle_in())
    this.#land()
  }

  /**
   * Navigation between frames. Called before the page updates: the old page
   * is kept as a ghost, the new one waits beyond the gate, and once the
   * page has updated the film advances.
   */
  advance(direction: 1 | -1, updated: Promise<unknown>): void {
    this.#film?.progress(1)
    if (reduced_motion()) {
      return
    }
    const { reel } = this.#parts
    const gap = this.#unit() * FRAME_GAP * direction
    const travel = reel.clientHeight * direction + gap
    const trail = ghost(reel, gap)
    const held = this.#hold()
    gsap.set(reel, { y: travel })
    updated
      .then(() => {
        this.#run(trail, travel)
        this.#roll(held, direction, TIMING.film * 0.8, EASE.travel)
      })
      .catch(() => {
        gsap.set(reel, { clearProps: 'transform' })
        trail.remove()
        release(held)
      })
  }

  /**
   * Moves to the gate, the canvas or the film. Called again mid-way, the
   * camera turns and runs on from wherever it is. Settles once the view is
   * reached, and never if another call took over.
   */
  async view(next: View, speed?: number): Promise<void> {
    this.#film?.progress(1)
    this.#shot?.kill()
    const target = aim(next)
    this.#turn(target.f)
    const shot = this.#shot_for(target, speed)
    this.#shot = shot
    shot.eventCallback('onUpdate', () => {
      this.#shoot()
    })
    await finished(shot)
    if (this.#shot === shot) {
      this.#shoot()
      this.#rest()
      this.#shot = undefined
    }
  }

  #shot_for(target: Camera, speed?: number): gsap.core.Timeline {
    if (reduced_motion()) {
      return gsap.timeline().set(this.#camera, target)
    }
    return this.#move(target).timeScale(speed ?? 1)
  }

  get film_ready(): boolean {
    return (
      this.#camera.f === 1 &&
      !this.#shot &&
      ![this.#film, this.#glide].some((motion) => motion?.isActive())
    )
  }

  /**
   * Sets which way the film runs, for a run starting from rest.
   */
  #turn(f: number): void {
    const from = this.#camera.f
    if (from === 0 || from === 1) {
      this.#run_sign = f < from ? -1 : 1
    }
  }

  /**
   * The camera's run to a view, as camera.ts plans it.
   */
  #move(target: Camera): gsap.core.Timeline {
    const timeline = gsap.timeline()
    for (const { vars, at } of plan(this.#camera, target)) {
      timeline.to(this.#camera, vars, at)
    }
    return timeline
  }

  /**
   * Once a view is reached, takes off what the camera set and the CSS
   * layout already shows: the film's, out of the index, and the step
   * back's, at the gate.
   */
  #rest(): void {
    const { body, lens, hole, strip, veil } = this.#parts
    const { p, f } = this.#camera
    if (!f) {
      gsap.set([strip, veil], { clearProps: 'visibility,opacity' })
      gsap.set(hole, { clearProps: 'transform' })
      this.settle()
    }
    if (!p) {
      gsap.set([body, lens, veil], { clearProps: 'transform' })
    }
  }

  roll_frame(direction: 1 | -1, updated: Promise<unknown>): void {
    if (reduced_motion()) {
      return
    }
    const held = this.#hold()
    updated.then(
      () => {
        this.#roll(held, direction, 0.5, EASE.respond)
      },
      () => {
        release(held)
      },
    )
  }

  /**
   * In the index, runs the film so the frame `offset` places from the
   * page's own is in the gate: under way at once, a little longer for
   * several frames. Retargets a run already under way from where it is.
   * `arrived` is called as the frame comes into the gate, and the frame's
   * details roll over with it, from the side the film runs from.
   */
  async glide(
    offset: number,
    arrived?: () => void,
    speed?: number,
  ): Promise<void> {
    const distance = Math.abs(offset - this.#offset)
    this.#offset = offset
    this.#glide?.kill()
    if (reduced_motion() || !distance) {
      this.#reel.pos = offset
      this.#thread()
      arrived?.()
      return
    }
    const duration = this.#glide_duration(distance, speed)
    const timeline = gsap
      .timeline({
        onUpdate: () => {
          this.#thread()
        },
      })
      .to(this.#reel, { pos: offset, duration, ease: EASE.respond }, 0)
      .call(() => arrived?.(), [], duration * ARRIVAL)
    this.#glide = timeline
    await finished(timeline)
  }

  #glide_duration(distance: number, speed?: number): number {
    return (TIMING.pull * (1 + 0.3 * (distance - 1))) / (speed ?? 1)
  }

  /**
   * Overlapped canvas-to-film relay: begins gliding toward `offset` as the
   * film finishes threading in so the motion flows without a dead pause.
   */
  async relay_in(offset: number, on_glide?: () => void): Promise<void> {
    const entering = this.view('film', 1.2)
    if (!reduced_motion()) {
      await new Promise((resolve) => setTimeout(resolve, 860))
    }
    on_glide?.()
    await Promise.all([entering, this.glide(offset, undefined, 1.15)])
  }

  /**
   * The page changed under the film, as it runs: the film is laid out from
   * the new page, `offset` frames from the one it is running to. The film
   * keeps its place on screen, and a run under way carries on to the same
   * frame from there.
   */
  rebase(offset: number): void {
    const shift = this.#offset - offset
    if (!shift) {
      return
    }
    this.#offset = offset
    this.#reel.pos -= shift
    const running = this.#glide?.isActive() === true
    this.#glide?.kill()
    this.#thread()
    if (running) {
      this.#carry_on()
    }
  }

  /**
   * Runs the film on to the frame it was running to, from where it is.
   */
  #carry_on(): void {
    this.#glide = gsap.to(this.#reel, {
      pos: this.#offset,
      duration: reduced_motion() ? 0 : TIMING.pull * 0.6,
      ease: EASE.respond,
      onUpdate: () => {
        this.#thread()
      },
    })
  }

  /**
   * The film pushed past its end: it gives a little that way, and springs
   * back.
   */
  bump(direction: 1 | -1): void {
    if (reduced_motion() || this.#glide?.isActive()) {
      return
    }
    const pos = this.#offset
    this.#glide = gsap
      .timeline({
        onUpdate: () => {
          this.#thread()
        },
      })
      .to(this.#reel, {
        pos: pos + direction * OVERSHOOT,
        duration: 0.16,
        ease: 'power2.out',
      })
      .to(this.#reel, { pos, duration: 0.6, ease: 'back.out(2)' })
  }

  /**
   * After a frame is chosen and its page is in: the film is laid out from
   * the new page, so its offset comes off without a visible move.
   */
  settle(): void {
    this.#glide?.kill()
    this.#offset = 0
    this.#reel.pos = 0
    gsap.set([this.#parts.strip, this.#parts.hole], {
      clearProps: 'transform',
    })
  }

  #hold(): Held {
    this.#rolling?.progress(1)
    return hold(this.#parts.site)
  }

  #roll(
    held: Held,
    direction: number,
    duration: number,
    ease: string,
  ): void {
    this.#rolling = roll(held, this.#parts.site, direction, {
      duration,
      ease,
    })
  }

  /**
   * The small slide: the old page leaves the gate as the new one comes in
   * behind it, and the body eases back a little as the film pulls.
   */
  #run(trail: HTMLElement, travel: number): void {
    const { reel, body, lens } = this.#parts
    const film = { duration: TIMING.film, ease: EASE.travel }
    this.#film = gsap
      .timeline({
        onComplete: () => {
          trail.remove()
          gsap.set(reel, { clearProps: 'transform' })
        },
      })
      .to(trail, { y: -travel, ...film }, 0)
      .to(reel, { y: 0, ...film }, 0)
    // At the gate the body eases back a little as the film pulls; stepped
    // back, the camera holds it.
    if (!this.#camera.p) {
      this.#film
        .to(
          [body, lens],
          {
            keyframes: { scale: [1, 0.955, 1] },
            duration: TIMING.film,
            ease: 'sine.inOut',
          },
          0,
        )
        .call(() => {
          gsap.set([body, lens], { clearProps: 'transform' })
        })
    }
  }

  /**
   * The figure, page lines, and chrome, settling in as the plate lands.
   */
  #settle_in(): gsap.core.Timeline {
    const figures = this.#page_figures()
    const tl = gsap.timeline({
      defaults: { ease: EASE.settle, duration: 0.65 },
    })
    if (figures.length) {
      tl.fromTo(
        figures,
        { autoAlpha: 0, scale: 1.055, y: 14 },
        { autoAlpha: 1, scale: 1, y: 0, duration: 0.9 },
        0,
      )
    }
    return tl
      .fromTo(
        this.#page_lines(),
        { autoAlpha: 0, y: '0.6em' },
        { autoAlpha: 1, y: 0, stagger: 0.07 },
        figures.length ? 0.14 : 0,
      )
      .fromTo(
        this.#parts.chrome,
        {
          autoAlpha: 0,
          y: (_: number, element: HTMLElement) =>
            Number(element.dataset.rise ?? 0),
        },
        { autoAlpha: 1, y: 0, stagger: 0.08 },
        0.16,
      )
  }

  /**
   * Ends the intro: the overlay goes, the CSS composition stays.
   */
  #land(): void {
    this.#intro.end()
    gsap.set(
      [
        ...this.#parts.chrome,
        ...this.#page_lines(),
        ...this.#page_figures(),
      ],
      {
        clearProps: 'all',
      },
    )
  }

  #page_lines(): Element[] {
    return [...this.#parts.reel.querySelectorAll(PAGE_LINES)]
  }

  #page_figures(): Element[] {
    return [...this.#parts.reel.querySelectorAll(PAGE_FIGURES)]
  }

  /**
   * Pixels per plate unit at the gate: the CSS `--u`.
   */
  #unit(): number {
    const { clientWidth, clientHeight } = this.#parts.site
    return pose('gate', clientWidth, clientHeight).s
  }

  /**
   * The step back: the body and the K and E scaled, rotated (from 90° on
   * portrait phones back to 0° horizontal), and moved as one. The scale
   * moves evenly in log space, and the point at the screen's centre glides
   * from the gate's to the hole's or the whole plate's.
   */
  #shoot(): void {
    const { site, body, lens, reel, veil } = this.#parts
    const { clientWidth: width, clientHeight: height } = site
    const { p, f, c } = this.#camera
    const gate = pose('gate', width, height)
    const back = pose('back', width, height)
    const canvas = pose('canvas', width, height)
    const end_s = zoom(back.s, canvas.s, c)
    const s = zoom(gate.s, end_s, p)
    const rot = lerp(gate.r, 0, p)
    const centre = lerp(back.x, canvas.x, c)
    const x = lerp(gate.x, centre, p)
    const angle = (rot * Math.PI) / 180
    const offset = (gate.x - x) * s
    reel.style.setProperty('--gate-progress', String(1 - p))
    lens.style.setProperty('--gate-progress', String(1 - p))
    site.toggleAttribute('data-back', p >= 0.5)
    gsap.set([body, lens], {
      scale: s / gate.s,
      rotation: rot,
      x: offset * Math.cos(angle),
      y: offset * Math.sin(angle),
    })
    // The veil follows the film's column across, and comes in only once the
    // plate is clear of the screen's edges.
    if (f || site.hasAttribute('data-film')) {
      gsap.set(veil, {
        x: (FILM_CENTRE - x) * s,
        scaleX: s / gate.s,
        autoAlpha: smoothstep(0.6, 1, Math.min(p, f)),
      })
      this.#thread(gate.s)
    }
    this.#surround(
      s / canvas.s,
      (centre - x) * s,
      (canvas.y - lerp(gate.y, back.y, p)) * s,
    )
  }

  /**
   * What is around the plate: laid out around the plate on the canvas, it
   * is scaled by `scale` about the screen's centre and moved by `x` and
   * `y`, so it stays in place around the plate as the plate moves, and
   * shown as far as the camera's `a` says.
   */
  #surround(scale: number, x: number, y: number): void {
    const { around } = this.#parts
    const { a } = this.#camera
    if (!desktop_effects.current) {
      around.reveal(fixed_canvas_reveal(this.#camera))
      return
    }
    around.reveal(a)
    if (a > 0) {
      around.place(scale, x, y)
    }
  }

  /**
   * The film, drawn from where it is (`#reel.pos`) and how far it is in
   * (`f`). In, it starts short of the gate by `RUN_IN` frames, shows at
   * once and runs up until the page's own frame, which is hollow, registers
   * around the page in the hole. Out, it fades where it is, without
   * running, so the frame in the gate is not seen to move. The page rides
   * in its hollow frame as far as the film is in: a run started before the
   * film shows leaves the page in the gate. The site's `--film` and `--run`
   * carry the same progress to what CSS draws around the film.
   */
  #thread(unit = this.#unit()): void {
    const { site, hole, strip } = this.#parts
    const pitch = FILM.pitch * unit
    const { f } = this.#camera
    site.toggleAttribute('data-film', f > 0)
    const sign = this.#run_sign
    const { pos } = this.#reel
    const run = sign > 0 ? RUN_IN * (1 - f) : 0
    gsap.set(strip, {
      autoAlpha: sign > 0 ? smoothstep(0, 0.12, f) : smoothstep(0, 1, f),
      y: (run - pos) * pitch,
    })
    gsap.set(hole, { y: -pos * f * pitch })
    site.style.setProperty('--film', String(f))
    site.style.setProperty('--run', String(sign))
  }

  /**
   * Whether the camera is off the gate: stepped back, or the film in.
   */
  #moved(): boolean {
    return this.#camera.p > 0 || this.#camera.f > 0
  }

  #resize = (): void => {
    if (this.#intro.busy) {
      this.#intro.render()
    }
    if (!this.#moved()) {
      return
    }
    if (!this.#shot?.isActive()) {
      this.#shoot()
    }
  }
}

/**
 * A still copy of an element, left in its place while the real one moves
 * on. `gap` draws the plate between frames on the side the film leaves
 * from.
 */
function ghost(element: HTMLElement, gap: number): HTMLElement {
  const copy = element.cloneNode(true) as HTMLElement
  copy.inert = true
  copy.setAttribute('aria-hidden', 'true')
  copy.classList.add('ghost')
  if (gap) {
    copy.style.boxShadow = `0 ${gap}px 0 var(--paper)`
  }
  element.after(copy)
  return copy
}

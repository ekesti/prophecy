import { gsap } from 'gsap'

import { FILM, pose } from '../plate/geometry.ts'
import { Intro, type IntroParts } from './intro.ts'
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
 * How long the second of the step back and the film waits on the first, in
 * seconds: the film threads in as the plate settles, and the plate comes
 * forward once the film is well away.
 */
const STAGGER = 0.3

/**
 * The camera's dials: `p` the step back, `f` the film.
 */
interface Camera {
  p: number
  f: number
}

/**
 * A view the camera can rest in.
 */
export interface View {
  /**
   * The plate stepped back, whole, with what is around it in view.
   */
  back: boolean
  /**
   * The film in, through the hole: the index.
   */
  film: boolean
}

/**
 * How far the film gives past its first or last frame, in frames.
 */
const OVERSHOOT = 0.16

/**
 * The page's lines, which rise in one after another as the intro lands.
 */
const PAGE_LINES = 'h1, h2, p, li'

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
   * Frames between the page's own and the one in the gate, in the index.
   */
  #offset = 0
  /**
   * The camera: `p` how far the plate has stepped back from the gate, `f`
   * how far the film is in. 0 and 0 at the gate; stepped back, 1 and 0; the
   * index, 1 and 1.
   */
  readonly #camera: Camera = { p: 0, f: 0 }
  /**
   * Where the camera is headed.
   */
  #view: View = { back: false, film: false }
  /**
   * Which way the film runs while it threads in or runs out: 1 up from
   * below, as it threads in, -1 up and away, as it runs out. It turns only
   * from rest, so a run turned back mid-way goes back the way it came.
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
    gsap.set([...this.#parts.chrome, ...this.#page_lines()], {
      autoAlpha: 0,
    })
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
   * Moves to a view: the plate stepped back or at the gate, the film in or
   * out. The index steps back whatever `back` says. Called again mid-way,
   * the camera turns and runs on from wherever it is. Settles once the view
   * is reached, and never if another call took over.
   */
  async view(next: View): Promise<void> {
    this.#film?.progress(1)
    this.#view = next
    this.#shot?.kill()
    const target = aim(next)
    this.#turn(target.f)
    this.#shot = reduced_motion()
      ? gsap.timeline().set(this.#camera, target)
      : this.#move(target)
    this.#shot.eventCallback('onUpdate', () => {
      this.#shoot()
    })
    await finished(this.#shot)
    this.#shoot()
    if (this.#view === next) {
      this.#rest()
    }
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
   * The camera's run to a view. Into the index the plate steps back first
   * and the film threads in as it settles; out, the film runs off first and
   * the plate comes forward behind it. Between the step back and the index
   * only the film runs.
   */
  #move(target: Camera): gsap.core.Timeline {
    const from = { ...this.#camera }
    const leaving = target.f < from.f
    const stepping = target.p !== from.p
    // In, the film waits on the plate; out, the plate waits on the film.
    const [step, film] = leaving
      ? [STAGGER, 0]
      : [0, stepping ? STAGGER : 0]
    const timeline = gsap.timeline()
    if (stepping) {
      timeline.to(this.#camera, step_tween(target.p), step)
    }
    if (target.f !== from.f) {
      timeline.to(this.#camera, film_tween(target.f, leaving), film)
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

  /**
   * In the index, runs the film so the frame `offset` places from the
   * page's own is in the gate: under way at once, a little longer for
   * several frames. Retargets a run already under way from where it is.
   * `arrived` is called as the frame comes into the gate, and the frame's
   * details roll over with it, from the side the film runs from.
   */
  async glide(offset: number, arrived: () => void): Promise<void> {
    const delta = offset - this.#offset
    const distance = Math.abs(delta)
    this.#offset = offset
    this.#glide?.kill()
    const y = -offset * this.#pitch()
    if (reduced_motion() || !distance) {
      gsap.set(this.#carried(), { y })
      arrived()
      return
    }
    const duration = TIMING.pull * (1 + 0.3 * (distance - 1))
    const timeline = gsap
      .timeline()
      .to(this.#carried(), { y, duration, ease: EASE.respond }, 0)
      .call(
        () => {
          const held = this.#hold()
          arrived()
          // Svelte writes the new frame's details in a microtask queued by
          // arrived(); this one runs after it.
          queueMicrotask(() => {
            this.#roll(held, Math.sign(delta), 0.5, EASE.respond)
          })
        },
        [],
        duration * ARRIVAL,
      )
    this.#glide = timeline
    await finished(timeline)
  }

  /**
   * The film pushed past its end: it gives a little that way, and springs
   * back.
   */
  bump(direction: 1 | -1): void {
    if (reduced_motion() || this.#glide?.isActive()) {
      return
    }
    const pitch = this.#pitch()
    const y = -this.#offset * pitch
    this.#glide = gsap
      .timeline()
      .to(this.#carried(), {
        y: y - direction * OVERSHOOT * pitch,
        duration: 0.16,
        ease: 'power2.out',
      })
      .to(this.#carried(), { y, duration: 0.6, ease: 'back.out(2)' })
  }

  /**
   * After a frame is chosen and its page is in: the film is laid out from
   * the new page, so its offset comes off without a visible move.
   */
  settle(): void {
    this.#glide?.kill()
    this.#offset = 0
    gsap.set(this.#carried(), { clearProps: 'transform' })
  }

  /**
   * What the film carries as it runs in the index: the strip, and the page
   * in the hole, which rides in its own hollow frame.
   */
  #carried(): HTMLElement[] {
    return [this.#parts.strip, this.#parts.hole]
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
   * The page's lines and the chrome, settling in as the plate lands.
   */
  #settle_in(): gsap.core.Timeline {
    return gsap
      .timeline({ defaults: { ease: EASE.settle, duration: 0.65 } })
      .fromTo(
        this.#page_lines(),
        { autoAlpha: 0, y: '0.6em' },
        { autoAlpha: 1, y: 0, stagger: 0.07 },
        0,
      )
      .fromTo(
        this.#parts.chrome,
        {
          autoAlpha: 0,
          y: (_: number, element: HTMLElement) =>
            Number(element.dataset.rise ?? 0),
        },
        { autoAlpha: 1, y: 0, stagger: 0.08 },
        0.1,
      )
  }

  /**
   * Ends the intro: the overlay goes, the CSS composition stays.
   */
  #land(): void {
    this.#intro.end()
    gsap.set([...this.#parts.chrome, ...this.#page_lines()], {
      clearProps: 'all',
    })
  }

  #page_lines(): Element[] {
    return [...this.#parts.reel.querySelectorAll(PAGE_LINES)]
  }

  #pitch(): number {
    return FILM.pitch * this.#unit()
  }

  /**
   * Pixels per plate unit at the gate: the CSS `--u`.
   */
  #unit(): number {
    const { clientWidth, clientHeight } = this.#parts.site
    return pose('gate', clientWidth, clientHeight).s
  }

  /**
   * Places the camera: the step back, then the film.
   */
  #shoot(): void {
    this.#place()
    this.#thread()
  }

  /**
   * The step back: the body and the K and E scaled and moved as one, as the
   * intro places its plate. The scale moves evenly in log space, and the
   * point at the screen's centre glides from the gate's to the hole's.
   */
  #place(): void {
    const { site, body, lens, veil } = this.#parts
    const { clientWidth: width, clientHeight: height } = site
    const { p, f } = this.#camera
    const gate = pose('gate', width, height)
    const back = pose('back', width, height)
    const s = zoom(gate.s, back.s, p)
    const x = lerp(gate.x, back.x, p)
    gsap.set([body, lens], {
      scale: s / gate.s,
      x: (gate.x - x) * s,
      y: (gate.y - lerp(gate.y, back.y, p)) * s,
    })
    // The veil follows the film's column across, and comes in only once the
    // plate is clear of the screen's edges.
    gsap.set(veil, {
      x: (FILM_CENTRE - x) * s,
      scaleX: s / gate.s,
      autoAlpha: smoothstep(0.6, 1, Math.min(p, f)),
    })
  }

  /**
   * The film: short of the gate by `RUN_IN` frames, it shows at once and
   * runs up until the page's own frame, which is hollow, registers around
   * the page in the hole. The page stays put meanwhile; out, if the film
   * was run on to another frame, the page slides back into the gate as the
   * film goes. The site's `--film` and `--run` carry the same progress to
   * what CSS draws around the film.
   */
  #thread(): void {
    const { site, hole, strip } = this.#parts
    const { f } = this.#camera
    const sign = this.#run_sign
    gsap.set(strip, {
      autoAlpha: smoothstep(0, 0.12, f),
      y: (-this.#offset + sign * RUN_IN * (1 - f)) * this.#pitch(),
    })
    gsap.set(hole, { y: -this.#offset * f * this.#pitch() })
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
    if (this.#moved() && !this.#shot?.isActive()) {
      this.#shoot()
      gsap.set(this.#carried(), { y: -this.#offset * this.#pitch() })
    }
  }
}

/**
 * The camera's settings for a view. The index is always stepped back.
 */
function aim(view: View): Camera {
  return { p: view.back || view.film ? 1 : 0, f: view.film ? 1 : 0 }
}

/**
 * The plate stepping back or forward.
 */
function step_tween(p: number): gsap.TweenVars {
  return { p, duration: TIMING.index, ease: EASE.reel }
}

/**
 * The film threading in, or running out.
 */
function film_tween(f: number, leaving: boolean): gsap.TweenVars {
  return leaving
    ? { f, duration: TIMING.unthread, ease: EASE.away }
    : { f, duration: TIMING.thread, ease: EASE.respond }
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

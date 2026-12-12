import { gsap } from 'gsap'

import { FILM, pose } from './geometry.ts'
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
   * The K space and the E ledger, on a screen-sized layer of their own that
   * moves with the body.
   */
  lens: HTMLElement
  /**
   * The hole's box, which carries the page. In the index it hands the hole
   * over to the page's frame on the film.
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
   * The camera's move to or from the index.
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
   * The index camera: 0 at the gate, 1 stepped back.
   */
  readonly #camera = { p: 0 }
  #open = false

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
      await ready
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
   * The index: the reel steps back around the hole, and the film comes up
   * around it.
   */
  async open(): Promise<void> {
    this.#film?.progress(1)
    this.#open = true
    await finished(this.#camera_to(1))
  }

  /**
   * Back from the index: the reel steps forward to the gate, and the page
   * takes the hole back from its frame on the film.
   */
  async close(): Promise<void> {
    this.#open = false
    await finished(this.#camera_to(0))
    const { body, lens, hole, strip, veil } = this.#parts
    gsap.set([body, lens, veil], { clearProps: 'transform' })
    gsap.set([hole, strip, veil], { clearProps: 'visibility,opacity' })
    this.settle()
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
      gsap.set(this.#parts.strip, { y })
      arrived()
      return
    }
    const duration = TIMING.pull * (1 + 0.3 * (distance - 1))
    const timeline = gsap
      .timeline()
      .to(this.#parts.strip, { y, duration, ease: EASE.respond }, 0)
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
      .to(this.#parts.strip, {
        y: y - direction * OVERSHOOT * pitch,
        duration: 0.16,
        ease: 'power2.out',
      })
      .to(this.#parts.strip, { y, duration: 0.6, ease: 'back.out(2)' })
  }

  /**
   * After a frame is chosen and its page is in: the film is laid out from
   * the new page, so its offset comes off without a visible move.
   */
  settle(): void {
    this.#glide?.kill()
    this.#offset = 0
    gsap.set(this.#parts.strip, { clearProps: 'transform' })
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
          gsap.set([reel, body, lens], { clearProps: 'transform' })
        },
      })
      .to(trail, { y: -travel, ...film }, 0)
      .to(reel, { y: 0, ...film }, 0)
      .to(
        [body, lens],
        {
          keyframes: { scale: [1, 0.955, 1] },
          duration: TIMING.film,
          ease: 'sine.inOut',
        },
        0,
      )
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
   * Moves the camera to the gate (0) or the index (1), from wherever it is.
   */
  #camera_to(p: number): gsap.core.Timeline {
    this.#shot?.kill()
    this.#shot = gsap.timeline().to(this.#camera, {
      p,
      duration: reduced_motion() ? 0 : TIMING.index,
      ease: EASE.reel,
      onUpdate: () => {
        this.#shoot()
      },
    })
    return this.#shot
  }

  /**
   * Places the body and the K space for the camera's progress, as the intro
   * places its plate: the scale moves evenly in log space, and the point at
   * the screen's centre glides from the gate's to the hole's. The page
   * hands the hole over to its own frame, which has the same layout, across
   * most of the move, never at a stretch where the camera is quick; the
   * film fades into the cuts early and out of them late.
   */
  #shoot(): void {
    const { site, body, lens, hole, strip, veil } = this.#parts
    const { clientWidth: width, clientHeight: height } = site
    const { p } = this.#camera
    const gate = pose('gate', width, height)
    const index = pose('index', width, height)
    const s = zoom(gate.s, index.s, p)
    const x = lerp(gate.x, index.x, p)
    gsap.set([body, lens], {
      scale: s / gate.s,
      x: (gate.x - x) * s,
      y: (gate.y - lerp(gate.y, index.y, p)) * s,
    })
    gsap.set(hole, { autoAlpha: 1 - smoothstep(0.02, 0.8, p) })
    gsap.set(strip, { autoAlpha: smoothstep(0, 0.3, p) })
    // The veil follows the film's column across, and comes in only once the
    // plate is clear of the screen's edges.
    gsap.set(veil, {
      x: (FILM_CENTRE - x) * s,
      scaleX: s / gate.s,
      autoAlpha: smoothstep(0.6, 1, p),
    })
  }

  #resize = (): void => {
    if (this.#intro.busy) {
      this.#intro.render()
    }
    if (this.#open && !this.#shot?.isActive()) {
      this.#shoot()
      gsap.set(this.#parts.strip, { y: -this.#offset * this.#pitch() })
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

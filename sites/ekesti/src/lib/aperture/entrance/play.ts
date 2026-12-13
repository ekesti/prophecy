import { gsap } from 'gsap'

import { HOLE, PLATE } from '#lib/brand/mark.ts'

import {
  EASE,
  TIMING,
  finished,
  lerp,
  wait,
  zoom,
} from '../motion/motion.ts'
import { pose } from '../plate/geometry.ts'

/**
 * The intro overlay's parts, drawn by intro.svelte: a cover in the ground's
 * ink with the hole cut once Full is out, and the moving plate.
 */
export interface IntroParts {
  /**
   * The overlay itself.
   */
  overlay: HTMLElement
  stage: SVGGElement
  cover: SVGPathElement
  full: SVGPathElement
  lead: SVGPathElement
  shutter: SVGRectElement
}

/**
 * The first load: Lead at the centre unfolds into Full at the same size,
 * then Full grows to the gate, where the CSS composition takes over.
 */
export class Intro {
  readonly #parts: IntroParts
  readonly #screen: HTMLElement
  /**
   * `u` runs Lead's centre to Full's, `k` the mark's pose to the gate's;
   * the shutter unfolds Lead into Full.
   */
  readonly #state = { u: 0, k: 0, shutter: PLATE.lead as number }

  /**
   * `screen` is the element whose size the poses are computed for.
   */
  constructor(parts: IntroParts, screen: HTMLElement) {
    this.#parts = parts
    this.#screen = screen
  }

  get busy(): boolean {
    return this.#parts.overlay.dataset.state === 'busy'
  }

  /**
   * Settles once `ready` has, and the loader has run on to full and held
   * there.
   */
  async loaded(ready: Promise<unknown>): Promise<void> {
    await ready
    this.#parts.overlay.dataset.phase = 'loaded'
    await wait(TIMING.fill + TIMING.full)
  }

  /**
   * Plays the intro once `ready` settles; `landing` is added to run as the
   * plate lands. Any key or press speeds the rest up.
   */
  async play(
    ready: Promise<unknown>,
    landing: () => gsap.core.Animation,
  ): Promise<void> {
    this.#parts.overlay.dataset.state = 'busy'
    this.render()
    await Promise.all([this.loaded(ready), wait(TIMING.rest)])
    this.#parts.overlay.dataset.phase = 'expand'
    const render = (): void => {
      this.render()
    }
    const timeline = gsap
      .timeline({ defaults: { onUpdate: render } })
      .call(() => {
        this.#unfold()
      })
      // Unfold: the plate extends right as the view recentres, size unchanged.
      .to(
        this.#state,
        {
          u: 1,
          shutter: PLATE.width + 2,
          duration: TIMING.unfold,
          ease: EASE.unfold,
        },
        'unfold',
      )
      // Grow: one long move to the gate.
      .to(
        this.#state,
        { k: 1, duration: TIMING.grow, ease: EASE.grow },
        `unfold+=${TIMING.unfold + TIMING.pause}`,
      )
      .add(landing(), `>-${TIMING.grow * 0.38}`)
    const skip = (): void => {
      timeline.timeScale(3)
    }
    addEventListener('pointerdown', skip, { once: true })
    addEventListener('keydown', skip, { once: true })
    await finished(timeline)
    removeEventListener('pointerdown', skip)
    removeEventListener('keydown', skip)
    this.end()
  }

  /**
   * Takes the overlay away: the CSS composition stays.
   */
  end(): void {
    gsap.killTweensOf(this.#state)
    this.#parts.overlay.dataset.state = 'idle'
  }

  /**
   * Puts the plate where the state says, for the screen's size now.
   */
  render(): void {
    const { clientWidth: width, clientHeight: height } = this.#screen
    const { u, k, shutter } = this.#state
    // Where the grow starts: the mark's size, its centre partway to Full's.
    const mark = pose('mark', width, height)
    const a = { ...mark, x: lerp(mark.x, pose('full', width, height).x, u) }
    const b = pose('gate', width, height)
    const s = zoom(a.s, b.s, k)
    const r = lerp(a.r, b.r, k)
    const tx = width / 2 - lerp(a.x, b.x, k) * s
    const ty = height / 2 - lerp(a.y, b.y, k) * s
    const { stage, cover, full, shutter: blind } = this.#parts
    const transform = r
      ? `rotate(${r} ${width / 2} ${height / 2}) matrix(${s} 0 0 ${s} ${tx} ${ty})`
      : `matrix(${s} 0 0 ${s} ${tx} ${ty})`
    stage.setAttribute('transform', transform)
    // Cover spans the full diagonal in plate units so rotation never exposes edges.
    const reach = Math.hypot(width, height) / s
    const cx = lerp(a.x, b.x, k)
    const cy = lerp(a.y, b.y, k)
    const x0 = cx - reach
    const y0 = cy - reach
    const x1 = cx + reach
    const y1 = cy + reach
    const screen = `M${x0} ${y0}H${x1}V${y1}H${x0}Z`
    const open = full.style.display !== 'none'
    cover.setAttribute('d', open ? screen + HOLE : screen)
    blind.setAttribute('x', String(shutter))
  }

  #unfold(): void {
    this.#parts.lead.style.display = 'none'
    this.#parts.full.style.display = ''
  }
}

/**
 * The camera: the dials every view of the aperture is drawn from, and how a
 * run between two views is timed. Pure: the controller tweens the dials as
 * `plan` says and draws from them.
 */
import type { gsap } from 'gsap'

import { EASE, TIMING } from './motion.ts'

/**
 * How long the second of the step back and the film waits on the first, in
 * seconds: the film threads in as the plate settles, and the plate comes
 * forward once the film is well away.
 */
const STAGGER = 0.3

/**
 * What is around the plate: how long its dither takes to come in and to go
 * out, in seconds, and how far into the plate's move it sets off, as a
 * share of the move's time. It shows as the plate steps back and goes as
 * the plate comes forward, scaling with it all the while.
 */
const AROUND = { arrive: 0.85, leave: 0.5, after: 0.12 } as const

/**
 * The camera's dials: `p` the step back, `f` the film, `a` what is around
 * the plate (0 hidden, 1 shown), `c` where the step back is centred (0 on
 * the hole, as the index is; 1 on the whole plate, as the canvas is).
 */
export interface Camera {
  p: number
  f: number
  a: number
  c: number
}

/**
 * When each dial sets off in a run, in seconds from its start.
 */
type Starts = Record<keyof Camera, number>

/**
 * One dial's tween in a run, and when it sets off.
 */
export interface Leg {
  vars: gsap.TweenVars
  at: number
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
 * The camera's settings for a view. The index is always stepped back.
 */
export function aim(view: View): Camera {
  const film = Number(view.film)
  const back = Number(view.back)
  const canvas = back * (1 - film)
  return { p: Math.max(back, film), f: film, a: canvas, c: canvas }
}

/**
 * The run from `from` to `target`: a tween for each dial that moves.
 */
export function plan(from: Camera, target: Camera): Leg[] {
  const starts = schedule(from, target)
  const dials = (['a', 'c', 'p', 'f'] as const).filter(
    (dial) => target[dial] !== from[dial],
  )
  return dials.map((dial) => ({
    vars: TWEENS[dial](target[dial], target[dial] < from[dial]),
    at: starts[dial],
  }))
}

/**
 * When each dial sets off. Into the index the plate steps back or comes
 * over to the hole first, and the film threads in as it settles; out, the
 * film fades first and the plate moves behind it. What is around the plate
 * goes at once, as the plate moves, and comes in just after the plate sets
 * off, scaling with it.
 */
function schedule(from: Camera, target: Camera): Starts {
  const leaving = target.f < from.f
  const p = leaving ? STAGGER : 0
  const f = !leaving && moving(from, target) ? STAGGER : 0
  return { a: 0, c: p, p, f, ...arrival(from, target, p) }
}

/**
 * Whether the plate moves: steps back or forward, or comes across.
 */
function moving(from: Camera, target: Camera): boolean {
  return target.p !== from.p || target.c !== from.c
}

/**
 * When what is around sets off to come in: just after the plate's move.
 */
function arrival(from: Camera, target: Camera, p: number): Partial<Starts> {
  if (target.a <= from.a) {
    return {}
  }
  return { a: p + TIMING.index * AROUND.after }
}

/**
 * Each dial's tween toward `to`, by whether it is going down.
 */
const TWEENS: Record<
  keyof Camera,
  (to: number, leaving: boolean) => gsap.TweenVars
> = {
  p: (p) => step_tween(p),
  c: (c) => ({ c, duration: TIMING.index, ease: EASE.reel }),
  f: (f, leaving) => film_tween(f, leaving),
  // Each piece dithers through its own share of the run.
  a: (a, leaving) =>
    leaving
      ? { a, duration: AROUND.leave, ease: 'power1.out' }
      : { a, duration: AROUND.arrive, ease: 'power1.out' },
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
    ? { f, duration: TIMING.unthread, ease: EASE.respond }
    : { f, duration: TIMING.thread, ease: EASE.respond }
}

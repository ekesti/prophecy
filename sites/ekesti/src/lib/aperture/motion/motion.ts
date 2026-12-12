import { gsap } from 'gsap'
import { CustomEase } from 'gsap/CustomEase'

/**
 * Timings, in seconds. One place to tune the whole piece.
 */
export const TIMING = {
  /**
   * The loader's last run to full, once the page is ready.
   */
  fill: 0.3,
  /**
   * The loader held full before the plate moves.
   */
  full: 0.6,
  /**
   * Lead at rest before it moves.
   */
  rest: 0.25,
  /**
   * Lead unfolds into Full at the same size.
   */
  unfold: 0.65,
  /**
   * A breath between unfolding and growing.
   */
  pause: 0.08,
  /**
   * Full grows and settles at the gate.
   */
  grow: 1.05,
  /**
   * The film advancing one frame.
   */
  film: 0.7,
  /**
   * The plate stepping back, whole, and forward again.
   */
  index: 0.8,
  /**
   * The film threading in through the hole, up into register.
   */
  thread: 1.05,
  /**
   * The film running up and out, quicker.
   */
  unthread: 0.55,
  /**
   * One frame run through the gate in the index.
   */
  pull: 0.5,
} as const

/**
 * Easing: most of each move happens early and fast, and the landing is a
 * firm deceleration over a short tail, so the end neither drifts at an even
 * pace nor crawls. As cubic-béziers, so CSS can share them: aperture.svelte
 * repeats `respond` and `settle` as custom properties.
 *
 * - `respond`: for what a click starts. Off the mark at once, braking firmly
 *   into place.
 * - `travel`: for film moving through the gate. A quick pull and a clean
 *   stop, the stop a touch longer than the pull.
 * - `grow`: the intro's one long move. A brief wind-up, most of the growth in
 *   the middle, then a firm landing.
 * - `unfold`: Lead opening into Full, the same shape, lighter.
 * - `settle`: lines and bands arriving.
 * - `away`: the film running out of the index, gathering speed as it goes.
 * - `reel`: the plate stepping back and forward again. The intro's shape, a
 *   little quicker off the mark, since a click starts it.
 */
const CURVES = {
  reel: '0.55,0,0.1,1',
  respond: '0.2,0.9,0.3,1',
  travel: '0.7,0,0.2,1',
  grow: '0.62,0,0.12,1',
  unfold: '0.6,0,0.2,1',
  settle: '0.2,0.9,0.35,1',
  away: '0.45,0,0.85,0.35',
} as const

type Curve = keyof typeof CURVES

/**
 * The curves by their GSAP names, once `prepare_motion` has registered
 * them.
 */
export const EASE = Object.fromEntries(
  Object.keys(CURVES).map((name) => [name, `aperture.${name}`]),
) as Record<Curve, string>

let prepared = false

/**
 * Registers the curves with GSAP and applies the development pace, once, on
 * the client.
 */
export function prepare_motion(): void {
  if (prepared) {
    return
  }
  gsap.registerPlugin(CustomEase)
  for (const [name, curve] of Object.entries(CURVES)) {
    CustomEase.create(EASE[name as Curve], curve)
  }
  gsap.globalTimeline.timeScale(1 / read_pace())
  prepared = true
}

/**
 * In development, `?slow=10` on the first load plays every move ten times
 * slower, until the next full load.
 */
function read_pace(): number {
  if (!import.meta.env.DEV) {
    return 1
  }
  const slow = Number(new URL(location.href).searchParams.get('slow'))
  return Math.max(1, slow || 1)
}

export function reduced_motion(): boolean {
  return matchMedia('(prefers-reduced-motion: reduce)').matches
}

export function lerp(a: number, b: number, k: number): number {
  return a + (b - a) * k
}

/**
 * Interpolates a scale evenly in log space, so a move between two sizes
 * reads at one pace at every size.
 */
export function zoom(a: number, b: number, k: number): number {
  return Math.exp(lerp(Math.log(a), Math.log(b), k))
}

/**
 * 0 below `from`, 1 above `to`, and a smooth S between.
 */
export function smoothstep(from: number, to: number, x: number): number {
  const t = Math.min(1, Math.max(0, (x - from) / (to - from)))
  return t * t * (3 - 2 * t)
}

/**
 * Resolves when a tween or timeline completes.
 */
export async function finished(
  animation: gsap.core.Animation,
): Promise<void> {
  await animation
}

export function wait(seconds: number): Promise<void> {
  return new Promise((resolve) => {
    gsap.delayedCall(seconds, resolve)
  })
}

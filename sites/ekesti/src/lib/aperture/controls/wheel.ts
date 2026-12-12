/**
 * Wheel travel that runs the film one frame, in pixels.
 */
const STEP = 24

/**
 * A gesture ends once the wheel has been still this long, in milliseconds.
 */
const QUIET = 180
const TAIL_DELTA = 4
const TAIL_MS = 80

/**
 * Turns wheel deltas into steps: one step a gesture, whether a mouse's
 * notch or a trackpad's swipe with its inertia.
 */
export class WheelSteps {
  readonly #step: (direction: 1 | -1) => void
  #last = -Infinity
  #sum = 0
  #spent_at: number | undefined
  #tail_start = Infinity

  constructor(step: (direction: 1 | -1) => void) {
    this.#step = step
  }

  /**
   * One wheel event's vertical delta, at `now` in milliseconds.
   */
  feed(delta: number, now: number, enabled = true): void {
    const previous = this.#last
    this.#last = now
    if (now - previous >= QUIET) {
      this.#sum = 0
      this.#spent_at = undefined
      this.#tail_start = Infinity
    }
    if (this.#inertia(delta, previous, now)) {
      return
    }
    if (!enabled) {
      this.#sum = 0
      this.#spent_at = now
      return
    }
    this.#accumulate(delta, now)
  }

  #accumulate(delta: number, now: number): void {
    this.#sum += delta
    if (Math.abs(this.#sum) >= STEP) {
      this.#spent_at = now
      this.#step(this.#sum > 0 ? 1 : -1)
      this.#sum = 0
    }
  }

  #inertia(delta: number, previous: number, now: number): boolean {
    if (this.#spent_at === undefined) {
      return false
    }
    if (Math.abs(delta) <= TAIL_DELTA) {
      this.#tail_start = Math.min(this.#tail_start, now)
      return true
    }
    const decay = previous - this.#tail_start
    this.#tail_start = Infinity
    if (decay < TAIL_MS || now - this.#spent_at < QUIET) {
      return true
    }
    this.#spent_at = undefined
    return false
  }
}

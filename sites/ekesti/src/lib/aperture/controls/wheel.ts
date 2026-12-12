/**
 * Wheel travel that runs the film one frame, in pixels.
 */
const STEP = 24

/**
 * A gesture ends once the wheel has been still this long, in milliseconds.
 */
const QUIET = 140

/**
 * Minimum gap before an accelerating same-direction stream counts as a
 * fresh swipe rather than the ramp-up of the current one, in milliseconds.
 */
const REARM = 180

interface Gesture {
  /**
   * Travel gathered toward a step.
   */
  sum: number
  /**
   * The gesture has taken its step.
   */
  spent: boolean
  /**
   * The step's direction.
   */
  sign: number
  /**
   * The smallest delta since the step, as trackpad inertia decays.
   */
  trough: number
  /**
   * When the step was taken.
   */
  at: number
}

const REST: Gesture = { sum: 0, spent: false, sign: 0, trough: 0, at: 0 }

/**
 * Turns wheel deltas into steps: one step a gesture, whether a mouse's
 * notch or a trackpad's swipe with its inertia. It re-arms when the wheel
 * rests, reverses, or speeds up again after decaying.
 */
export class WheelSteps {
  readonly #step: (direction: 1 | -1) => void
  #gesture = REST
  #quiet: ReturnType<typeof setTimeout> | undefined

  constructor(step: (direction: 1 | -1) => void) {
    this.#step = step
  }

  /**
   * One wheel event's vertical delta, at `now` in milliseconds.
   */
  feed(delta: number, now = performance.now()): void {
    clearTimeout(this.#quiet)
    this.#quiet = setTimeout(() => {
      this.#gesture = REST
    }, QUIET)
    if (this.#rearm(delta, now)) {
      this.#gesture = REST
    }
    this.#spend(delta, now)
  }

  destroy(): void {
    clearTimeout(this.#quiet)
  }

  #rearm(delta: number, now: number): boolean {
    const gesture = this.#gesture
    if (!gesture.spent) {
      return false
    }
    const size = Math.abs(delta)
    if (delta * gesture.sign < 0) {
      return size >= 4
    }
    gesture.trough = Math.min(gesture.trough, size)
    return now - gesture.at > REARM && size > gesture.trough * 2 + 4
  }

  #spend(delta: number, now: number): void {
    if (this.#gesture.spent) {
      return
    }
    const sum = this.#gesture.sum + delta
    if (Math.abs(sum) < STEP) {
      this.#gesture = { ...this.#gesture, sum }
      return
    }
    const direction = sum > 0 ? 1 : -1
    this.#gesture = {
      sum: 0,
      spent: true,
      sign: direction,
      trough: Math.abs(delta),
      at: now,
    }
    this.#step(direction)
  }
}

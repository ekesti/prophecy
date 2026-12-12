import { describe, expect, it } from 'bun:test'

import { WheelSteps } from '#lib/aperture/controls/wheel.ts'

function wheel(): { steps: number[]; wheel: WheelSteps } {
  const steps: number[] = []
  return {
    steps,
    wheel: new WheelSteps((direction) => steps.push(direction)),
  }
}

describe('WheelSteps', () => {
  it('takes one step a gesture, however long it runs', () => {
    const { steps, wheel: w } = wheel()
    for (let at = 0; at < 600; at += 16) {
      w.feed(30, at)
    }
    w.destroy()
    expect(steps).toEqual([1])
  })

  it('steps back the other way at once', () => {
    const { steps, wheel: w } = wheel()
    w.feed(30, 0)
    w.feed(-30, 16)
    w.destroy()
    expect(steps).toEqual([1, -1])
  })

  it('takes a fresh swipe once inertia has decayed', () => {
    const { steps, wheel: w } = wheel()
    w.feed(40, 0)
    w.feed(5, 100)
    w.feed(40, 300)
    w.destroy()
    expect(steps).toEqual([1, 1])
  })

  it('gathers small deltas into a step', () => {
    const { steps, wheel: w } = wheel()
    w.feed(10, 0)
    w.feed(10, 16)
    expect(steps).toEqual([])
    w.feed(10, 32)
    w.destroy()
    expect(steps).toEqual([1])
  })
})

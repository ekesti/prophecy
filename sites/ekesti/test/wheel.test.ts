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
  it('discards a swipe started while the film is opening', () => {
    const { steps, wheel: trackpad } = wheel()
    trackpad.feed(6, 0, false)
    trackpad.feed(48, 16)
    trackpad.feed(28, 32)
    expect(steps).toEqual([])
    trackpad.feed(-30, 250)
    expect(steps).toEqual([-1])
  })

  it('drops wheel travel during navigation instead of queuing it', () => {
    const { steps, wheel: trackpad } = wheel()
    trackpad.feed(32, 0)
    trackpad.feed(54, 220, false)
    trackpad.feed(32, 270)
    expect(steps).toEqual([1])
    trackpad.feed(30, 510)
    expect(steps).toEqual([1, 1])
  })

  it('takes one step a gesture, however long it runs', () => {
    const { steps, wheel: w } = wheel()
    for (let at = 0; at < 600; at += 16) {
      w.feed(30, at)
    }
    expect(steps).toEqual([1])
  })

  it('ignores trackpad rebound until the gesture ends', () => {
    const { steps, wheel: w } = wheel()
    w.feed(30, 0)
    w.feed(-30, 16)
    expect(steps).toEqual([1])
    w.feed(-30, 220)
    expect(steps).toEqual([1, -1])
  })

  it('does not rearm on renewed acceleration within a swipe', () => {
    const { steps, wheel: trackpad } = wheel()
    trackpad.feed(90, 0)
    trackpad.feed(3, 110)
    trackpad.feed(56, 220)
    trackpad.feed(1, 335)
    trackpad.feed(75, 460)
    expect(steps).toEqual([1])
  })

  it('takes a fresh swipe once inertia has decayed', () => {
    const { steps, wheel: w } = wheel()
    w.feed(40, 0)
    w.feed(5, 100)
    w.feed(40, 300)
    expect(steps).toEqual([1, 1])
  })

  it('accepts successive swipes without a silent gap between tails', () => {
    const { steps, wheel: trackpad } = wheel()
    let now = 0
    for (const sign of [1, 1, -1, -1]) {
      for (const delta of [5, 17, 48, 84, 65, 47, 38, 22, 14, 8, 4, 3, 2]) {
        trackpad.feed(sign * delta, now)
        now += 16
      }
      for (let count = 0; count < 24; count += 1) {
        trackpad.feed(sign, now)
        now += 16
      }
    }
    expect(steps).toEqual([1, 1, -1, -1])
  })

  it('never spends the tail itself, even after a long decay', () => {
    const { steps, wheel: trackpad } = wheel()
    trackpad.feed(90, 0)
    for (let now = 16; now < 1200; now += 16) {
      trackpad.feed(2, now)
    }
    expect(steps).toEqual([1])
  })

  it('gathers small deltas into a step', () => {
    const { steps, wheel: w } = wheel()
    w.feed(10, 0)
    w.feed(10, 16)
    expect(steps).toEqual([])
    w.feed(10, 32)
    expect(steps).toEqual([1])
  })
})

import { describe, expect, it } from 'bun:test'

import {
  type Camera,
  aim,
  fixed_canvas_reveal,
  plan,
} from '#lib/aperture/motion/camera.ts'
import { band_height, pose } from '#lib/aperture/plate/geometry.ts'

const GATE = aim('gate')
const CANVAS = aim('canvas')
const INDEX = aim('film')

describe('phone framing', () => {
  it('keeps the fixed grid hidden during the turn and film centering', () => {
    expect(fixed_canvas_reveal(GATE)).toBe(0)
    expect(fixed_canvas_reveal(INDEX)).toBe(0)
    expect(fixed_canvas_reveal({ ...CANVAS, p: 0.9 })).toBe(0)
    expect(fixed_canvas_reveal({ ...CANVAS, c: 0.9 })).toBe(0)
    expect(fixed_canvas_reveal(CANVAS)).toBe(1)
  })

  it('fades the fixed grid from the current pose on reversal', () => {
    const arriving = { ...CANVAS, p: 0.97, c: 0.97 }
    expect(fixed_canvas_reveal(arriving)).toBeCloseTo(0.5)
    expect(fixed_canvas_reveal({ ...arriving, a: 0.4 })).toBeCloseTo(0.2)
  })

  it('turns only the gate at the portrait breakpoint', () => {
    expect(pose('gate', 600, 689).r).toBe(0)
    expect(pose('gate', 600, 690).r).toBe(90)
    expect(pose('gate', 680, 850).r).toBe(0)
    expect(pose('back', 390, 844).r).toBe(0)
    expect(pose('canvas', 390, 844).r).toBe(0)
  })

  it('keeps the upright panel and scene inside the two bands', () => {
    for (const [width, height] of [
      [320, 568],
      [390, 844],
      [430, 932],
    ]) {
      const gate = pose('gate', width, height)
      const room = height - 2 * band_height(width, height)
      expect(gate.s * 238).toBeLessThan(room)
      expect(gate.s * 160).toBeLessThan(width)
      expect(pose('canvas', width, height).s * 600).toBeLessThan(width)
      expect(pose('back', width, height).s * 224).toBeLessThan(width - 88)
    }
  })

  it('keeps the horizontal plate clear of short landscape controls', () => {
    const room = 320 - 2 * band_height(568, 320)
    expect(pose('gate', 568, 320).s * 160).toBeLessThanOrEqual(room)
  })

  it('aligns the gate and canvas to the same phone margins', () => {
    for (const width of [320, 375, 390, 414, 430]) {
      const height = width * 2
      const gate = pose('gate', width, height)
      const canvas = pose('canvas', width, height)
      expect(width / 2 - gate.s * 80).toBeCloseTo(12)
      expect(width / 2 - canvas.s * 300).toBeCloseTo(12)
    }
  })
})

function starts(from: Camera, to: Camera): Record<string, number> {
  return Object.fromEntries(
    plan(from, to).map(({ vars, at }) => [
      Object.keys(vars).find((key) => key in from),
      at,
    ]),
  )
}

describe('aim', () => {
  it('steps back for the canvas and the index alike', () => {
    expect(GATE).toEqual({ p: 0, f: 0, a: 0, c: 0 })
    expect(CANVAS).toEqual({ p: 1, f: 0, a: 1, c: 1 })
    expect(INDEX).toEqual({ p: 1, f: 1, a: 0, c: 0 })
  })
})

describe('plan', () => {
  it('moves only the dials that change', () => {
    expect(plan(CANVAS, CANVAS)).toEqual([])
  })

  it('brings what is around in just after the plate steps back', () => {
    const at = starts(GATE, CANVAS)
    expect(at.p).toBe(0)
    expect(at.a).toBeGreaterThan(at.p)
  })

  it('threads the film in after the plate comes over to the hole', () => {
    const at = starts(CANVAS, INDEX)
    expect(at.a).toBe(0)
    expect(at.c).toBe(0)
    expect(at.f).toBeGreaterThan(0)
  })

  it('takes the film away before the plate moves', () => {
    const at = starts(INDEX, CANVAS)
    expect(at.f).toBe(0)
    expect(at.c).toBeGreaterThan(0)
    expect(at.a).toBeGreaterThan(at.c)
  })

  it('returns straight from film to gate without revealing the canvas', () => {
    const at = starts(INDEX, GATE)
    expect(at.f).toBe(0)
    expect(at.p).toBeGreaterThan(at.f)
    expect(at.a).toBeUndefined()
    expect(at.c).toBeUndefined()
  })
})

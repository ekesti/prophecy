import { describe, expect, it } from 'bun:test'

import { type Camera, aim, plan } from '#lib/aperture/motion/camera.ts'

const GATE = aim('gate')
const CANVAS = aim('canvas')
const INDEX = aim('film')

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

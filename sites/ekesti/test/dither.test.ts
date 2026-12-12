import { describe, expect, it } from 'bun:test'

import { bayer } from '#lib/aperture/around/dither.ts'

describe('bayer', () => {
  it('orders all 64 cells of the tile once each', () => {
    const values = Array.from({ length: 64 }, (_, index) =>
      bayer(index % 8, Math.floor(index / 8)),
    )
    const sorted = values.toSorted((a, b) => a - b)
    expect(sorted).toEqual(Array.from({ length: 64 }, (_, n) => n / 64))
  })

  it('orders its first cells as the backdrop shader does', () => {
    expect(bayer(0, 0)).toBe(0)
    expect(bayer(1, 1)).toBe(0.25)
    expect(bayer(1, 0)).toBe(0.5)
    expect(bayer(0, 1)).toBe(0.75)
  })
})

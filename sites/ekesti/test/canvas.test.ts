import { describe, expect, it } from 'bun:test'

import { compose, justify, type Rect } from '#lib/aperture/around/canvas.ts'

const close = (a: number, b: number): void => {
  expect(Math.abs(a - b)).toBeLessThan(1e-6)
}

describe('justify', () => {
  it('fills a row region edge to edge, gaps between', () => {
    const out = new Map<string, Rect>()
    justify(
      {
        box: { x: 10, y: 20, w: 500, h: 100 },
        axis: 'row',
        nodes: [
          { id: 'a', aspect: 1 },
          { id: 'b', aspect: 2 },
          { id: 'c', aspect: 1 },
        ],
      },
      10,
      out,
    )
    const [a, b, c] = ['a', 'b', 'c'].map((id) => out.get(id)!)
    close(a.x, 10)
    close(b.x, a.x + a.w + 10)
    close(c.x, b.x + b.w + 10)
    close(c.x + c.w, 510)
    close(b.w, a.w * 2)
    for (const rect of [a, b, c]) {
      close(rect.y, 20)
      close(rect.h, 100)
    }
  })

  it('takes a second line when that strains the pieces less', () => {
    const out = new Map<string, Rect>()
    justify(
      {
        box: { x: 0, y: 0, w: 200, h: 210 },
        axis: 'row',
        lines: 2,
        nodes: [
          { id: 'a', aspect: 1 },
          { id: 'b', aspect: 1 },
          { id: 'c', aspect: 1 },
          { id: 'd', aspect: 1 },
        ],
      },
      10,
      out,
    )
    close(out.get('a')!.y, 0)
    close(out.get('c')!.y, 110)
    close(out.get('d')!.x + out.get('d')!.w, 200)
  })

  it('runs columns down a tall region', () => {
    const out = new Map<string, Rect>()
    justify(
      {
        box: { x: 0, y: 0, w: 100, h: 310 },
        axis: 'column',
        nodes: [
          { id: 'a', aspect: 1 },
          { id: 'b', aspect: 0.5 },
        ],
      },
      10,
      out,
    )
    close(out.get('a')!.w, 100)
    close(out.get('b')!.y + out.get('b')!.h, 310)
    close(out.get('b')!.h, out.get('a')!.h * 2)
  })

  it('stacks children across a line', () => {
    const out = compose(
      [
        {
          box: { x: 0, y: 0, w: 300, h: 100 },
          axis: 'row',
          nodes: [
            { id: 'a', aspect: 2 },
            {
              aspect: 1,
              stack: [
                { id: 'b', aspect: 2 },
                { id: 'c', aspect: 2 },
              ],
            },
          ],
        },
      ],
      10,
    )
    const [b, c] = [out.get('b')!, out.get('c')!]
    close(b.x, c.x)
    close(b.w, c.w)
    close(c.y, b.y + b.h + 10)
    close(c.y + c.h, 100)
  })
})

import { describe, expect, it } from 'bun:test'

import {
  MARGIN,
  UNIT,
  facing,
  plan_blueprint,
  route,
  rounded_path,
  side_point,
} from '#src/docs/components/blueprint/plan.ts'

const at = (units: number): number => MARGIN + units * UNIT

function first<T>(items: readonly T[]): T {
  const [item] = items

  if (item === undefined) {
    throw new Error('expected at least one item')
  }
  return item
}

describe('plan_blueprint', () => {
  it('sizes the sheet from the grid and places parts in units', () => {
    const plan = plan_blueprint({
      grid: [10, 6],
      parts: [{ id: 'a', at: [1, 2], size: [3, 2] }],
    })

    expect(plan.width).toBe(10 * UNIT + 2 * MARGIN)
    expect(plan.height).toBe(6 * UNIT + 2 * MARGIN)
    expect(plan.parts[0]?.rect).toEqual({
      x: at(1),
      y: at(2),
      w: 3 * UNIT,
      h: 2 * UNIT,
    })
  })

  it('routes links between facing sides, with an elbow when offset', () => {
    const plan = plan_blueprint({
      parts: [
        { id: 'a', at: [0, 0], size: [4, 2] },
        { id: 'b', at: [8, 4], size: [4, 2] },
      ],
      links: [{ from: 'a', to: 'b', label: 'go' }],
    })
    const link = first(plan.links)

    expect(link.ends).toEqual(['a', 'b'])
    expect(link.d.startsWith(`M ${at(4)} ${at(1)}`)).toBe(true)
    expect(link.d.endsWith(`L ${at(8)} ${at(5)}`)).toBe(true)
    expect(link.d).toContain('Q')
    expect(link.labelAt).toBeDefined()
  })

  it('honours explicit sides and drops links to unknown parts', () => {
    const plan = plan_blueprint({
      parts: [
        { id: 'a', at: [0, 0] },
        { id: 'b', at: [0, 6] },
      ],
      links: [
        { from: 'a.e', to: 'b.e' },
        { from: 'a', to: 'missing' },
      ],
    })

    expect(plan.links).toHaveLength(1)
    expect(plan.links[0]?.d.startsWith(`M ${at(4)} ${at(1)}`)).toBe(true)
  })

  it('measures dimensions and points notes at the nearest edge', () => {
    const plan = plan_blueprint({
      parts: [{ id: 'a', at: [2, 2], size: [4, 2] }],
      dims: [{ from: [2, 2], to: [6, 2], label: '4 u', offset: -1 }],
      notes: [{ to: 'a', at: [10, 3], text: 'edge', n: 1 }],
    })
    const dim = first(plan.dims)
    const note = first(plan.notes)

    expect(dim.vertical).toBe(false)
    expect(dim.line).toEqual([
      [at(2), at(1)],
      [at(6), at(1)],
    ])
    expect(note.target).toEqual([at(6), at(3)])
    expect(note.n).toBe('1')
    expect(note.flip).toBe(false)
  })

  it('lays parts on an isometric plane and stacks them by height', () => {
    const plan = plan_blueprint({
      projection: 'iso',
      parts: [
        { id: 'low', at: [0, 0], size: [6, 6], z: 0 },
        { id: 'high', at: [0, 0], size: [6, 6], z: 4 },
      ],
      links: [{ from: 'low', to: 'high' }],
    })

    expect(plan.iso).toBe(true)
    expect(plan.links).toHaveLength(0)
    expect(plan.parts[0]?.plane).toContain('matrix(')
    expect(plan.parts[0]?.plane).not.toBe(plan.parts[1]?.plane)
  })

  it('spreads axis ticks and their labels along the axis', () => {
    const plan = plan_blueprint({
      marks: [
        {
          kind: 'axis',
          at: [0, 0],
          to: [8, 0],
          ticks: 2,
          labels: ['0', '4', '8'],
        },
      ],
    })

    expect(plan.marks[0]?.ticks.map(({ at: [x] }) => x)).toEqual([
      at(0),
      at(4),
      at(8),
    ])
    expect(plan.marks[0]?.ticks.map(({ label }) => label)).toEqual([
      '0',
      '4',
      '8',
    ])
  })
})

describe('routing helpers', () => {
  const box = { x: 0, y: 0, w: 40, h: 20 }

  it('finds side midpoints and the facing side', () => {
    expect(side_point(box, 'e')).toEqual([40, 10])
    expect(facing(box, { x: 0, y: 100, w: 10, h: 10 })).toBe('s')
    expect(facing(box, { x: -100, y: 0, w: 10, h: 10 })).toBe('w')
  })

  it('keeps aligned routes straight and bends the rest', () => {
    expect(route([0, 0], 'e', [50, 0], 'w')).toHaveLength(2)
    expect(route([0, 0], 'e', [50, 30], 'w')).toEqual([
      [0, 0],
      [25, 0],
      [25, 30],
      [50, 30],
    ])
    expect(route([0, 0], 'e', [50, 30], 'n')).toEqual([
      [0, 0],
      [50, 0],
      [50, 30],
    ])
  })

  it('rounds corners without overshooting short segments', () => {
    const d = rounded_path([
      [0, 0],
      [4, 0],
      [4, 20],
    ])

    expect(d).toBe('M 0 0 L 2 0 Q 4 0 4 2 L 4 20')
  })
})

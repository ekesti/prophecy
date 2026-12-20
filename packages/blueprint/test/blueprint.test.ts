import { describe, expect, it } from 'bun:test'
import { readFileSync } from 'node:fs'
import { join } from 'node:path'

import {
  MARGIN,
  UNIT,
  facing,
  isoPoint,
  planBlueprint,
  route,
  roundedPath,
  sidePoint,
} from '#src/plan.ts'

const at = (units: number): number => MARGIN + units * UNIT

function first<T>(items: readonly T[]): T {
  const [item] = items

  if (item === undefined) {
    throw new Error('expected at least one item')
  }
  return item
}

describe('planBlueprint', () => {
  it('sizes the sheet from the grid and places parts in units', () => {
    const plan = planBlueprint({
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

  it('routes wires between facing sides, with an elbow when offset', () => {
    const plan = planBlueprint({
      parts: [
        { id: 'a', at: [0, 0], size: [4, 2] },
        { id: 'b', at: [8, 4], size: [4, 2] },
      ],
      wires: [{ from: 'a', to: 'b', label: 'go' }],
    })
    const link = first(plan.wires)

    expect(link.ends).toEqual(['a', 'b'])
    expect(link.d.startsWith(`M ${at(4)} ${at(1)}`)).toBe(true)
    expect(link.d.endsWith(`L ${at(8)} ${at(5)}`)).toBe(true)
    expect(link.d).toContain('Q')
    expect(link.labelAt).toBeDefined()
  })

  it('honours explicit sides and drops wires to unknown parts', () => {
    const plan = planBlueprint({
      parts: [
        { id: 'a', at: [0, 0] },
        { id: 'b', at: [0, 6] },
      ],
      wires: [
        { from: 'a.e', to: 'b.e' },
        { from: 'a', to: 'missing' },
      ],
    })

    expect(plan.wires).toHaveLength(1)
    expect(plan.wires[0]?.d.startsWith(`M ${at(4)} ${at(1)}`)).toBe(true)
  })

  it('measures dimensions and points notes at the nearest edge', () => {
    const plan = planBlueprint({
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
    const plan = planBlueprint({
      projection: 'iso',
      parts: [
        { id: 'low', at: [0, 0], size: [6, 6], z: 0 },
        { id: 'high', at: [0, 0], size: [6, 6], z: 4 },
      ],
      wires: [{ from: 'low', to: 'high' }],
    })

    expect(plan.iso).toBe(true)
    expect(plan.wires).toHaveLength(0)
    expect(plan.parts[0]?.plane).toContain('matrix(')
    expect(plan.parts[0]?.plane).not.toBe(plan.parts[1]?.plane)
  })

  it('spreads axis ticks and their labels along the axis', () => {
    const plan = planBlueprint({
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

  it('finds side midpoints, isometric points, and the facing side', () => {
    expect(sidePoint(box, 'e')).toEqual([40, 10])
    expect(isoPoint([0, 0], 0, [0, 0])).toEqual([MARGIN, MARGIN])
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
    const d = roundedPath([
      [0, 0],
      [4, 0],
      [4, 20],
    ])

    expect(d).toBe('M 0 0 L 2 0 Q 4 0 4 2 L 4 20')
  })
})

describe('0.2.0 API & accessibility standards', () => {
  const srcDir = join(import.meta.dir, '../src')
  const indexSource = readFileSync(join(srcDir, 'index.ts'), 'utf8')
  const blueprintSource = readFileSync(
    join(srcDir, 'blueprint.svelte'),
    'utf8',
  )
  const shotSource = readFileSync(join(srcDir, 'shot.svelte'), 'utf8')

  it('exports camelCase geometry API without 0.1.x snake_case duplicates', () => {
    expect(indexSource).toContain('planBlueprint')
    expect(indexSource).toContain('isoPoint')
    expect(indexSource).toContain('sidePoint')
    expect(indexSource).toContain('roundedPath')
    expect(indexSource).not.toContain('plan_blueprint')
    expect(indexSource).not.toContain('iso_point')
    expect(indexSource).not.toContain('side_point')
    expect(indexSource).not.toContain('rounded_path')
  })

  it('guards all idle keyframes and transitions under prefers-reduced-motion', () => {
    const reducedBlock = blueprintSource.slice(
      blueprintSource.indexOf('@media (prefers-reduced-motion: reduce)'),
    )

    expect(reducedBlock).toContain(
      '@media (prefers-reduced-motion: reduce)',
    )
    expect(reducedBlock).toContain('.bp-link path')
    expect(reducedBlock).toContain('.bp-face')
    expect(reducedBlock).toContain('.bp-part')
    expect(reducedBlock).toContain('.bp-callout')
    expect(reducedBlock).toContain('transition: none;')
    expect(reducedBlock).toContain('.is-live .bp-pulse')
    expect(reducedBlock).toContain('.is-live .bp-ping')
    expect(reducedBlock).toContain(
      '.is-live.is-iso .bp-part:not(.is-accent) .bp-face',
    )
    expect(reducedBlock).toContain(
      '.is-live.is-iso .bp-part.is-accent .bp-fill',
    )
    expect(reducedBlock).toContain('.is-live .bp-satellite')
    expect(reducedBlock).toContain('.p-blueprint-fs-stage.is-live')
    expect(reducedBlock).toContain('animation: none;')
  })

  it('provides accessible fullscreen dialog without duplicate scrim button', () => {
    expect(blueprintSource).not.toContain('p-blueprint-fs-scrim')
    expect(blueprintSource).toContain('class="p-blueprint-fs-backdrop"')
    expect(blueprintSource).toContain('aria-hidden="true"')
    expect(blueprintSource).toContain('trapFocus')
    expect(blueprintSource).toContain('restoreFocus')
    expect(blueprintSource).toContain('lockBodyScroll')
    expect(blueprintSource).toContain('min-width: 2.75rem')
    expect(blueprintSource).toContain('min-height: 2.75rem')
  })

  it('has zero Prophecy --p-* token leaks in Svelte components', () => {
    expect(blueprintSource).not.toMatch(/--p-/)
    expect(shotSource).not.toMatch(/--p-/)
  })

  it('has zero external icon or named container query couplings', () => {
    expect(blueprintSource).not.toContain('@lucide/svelte')
    expect(blueprintSource).not.toContain('@container article')
    expect(blueprintSource).toContain('container-type: inline-size')
    expect(blueprintSource).toContain('data-wide=""')
    expect(shotSource).toContain('data-wide=""')
  })
})

/**
 * The station script: an invented alphabet drawn on a 4 × 6 grid. Every
 * character maps to the same glyph each time, so lines of it read as a real
 * writing system. It is texture and never carries meaning.
 */
export type Cell = readonly [x: number, y: number, w: number, h: number]

const GLYPH_WIDTH = 4
export const GLYPH_HEIGHT = 6
const GLYPH_GAP = 1.5
const WORD_GAP = 3

const BAR_ROWS = [0, 2, 3, 5] as const

function hash(char: string): number {
  return (
    Math.imul((char.codePointAt(0) ?? 0) ^ 0x9e37_79b9, 2_654_435_761) >>> 0
  )
}

function bars(h: number, stem: number): Cell[] {
  const cells: Cell[] = []

  BAR_ROWS.forEach((row, i) => {
    if (((h >>> (2 + i)) & 1) === 0) return

    const length = 2 + ((h >>> (6 + i)) & 1)

    cells.push([stem === 0 ? 1 : GLYPH_WIDTH - 1 - length, row, length, 1])
  })

  return cells.length > 0 ? cells : [[1, 0, 2, 1]]
}

function dot(h: number): Cell[] {
  if (((h >>> 10) & 1) === 0) {
    return []
  }

  return [[1 + ((h >>> 11) & 1), (h >>> 12) & 1 ? 1 : 4, 1, 1]]
}

function glyph(char: string): Cell[] {
  const h = hash(char)
  const stem = h & 1 ? 0 : GLYPH_WIDTH - 1
  const top = (h >>> 1) & 1

  return [[stem, 1 - top, 1, 5 + top], ...bars(h, stem), ...dot(h)]
}

export interface Line {
  cells: Cell[]
  width: number
}

export function line(text: string): Line {
  const cells: Cell[] = []
  let x = 0

  for (const char of text.toLowerCase()) {
    if (char === ' ') {
      x += WORD_GAP
      continue
    }

    for (const [cx, cy, w, h] of glyph(char)) cells.push([x + cx, cy, w, h])
    x += GLYPH_WIDTH + GLYPH_GAP
  }

  return { cells, width: Math.max(0, x - GLYPH_GAP) }
}

/**
 * Bars of a mock barcode: widths 1 to 3, bar and space alternating.
 */
export function barcode(text: string): number[] {
  const widths = [2, 1, 1, 2]

  for (const char of text) {
    const h = hash(char)

    for (let i = 0; i < 4; i += 1) widths.push(1 + ((h >>> (i * 2)) % 3))
  }

  return [...widths, 1, 2, 1, 2]
}

/**
 * Procedural 6 × 8 bitmap font atlas of 12 ASCII glyphs sorted strictly by
 * pixel density, baked into an alpha mask for WebGL glyph-density
 * dithering. Each glyph occupies a 5 × 7 grid inside its 6 × 8 cell
 * (leaving 1 px gap on the right and bottom so rows and columns read
 * cleanly at 1:1 pixels).
 */
export const GLYPH_W = 6
export const GLYPH_H = 8

const GLYPHS: readonly (readonly string[])[] = [
  // 0: ' ' (0 px)
  ['.....', '.....', '.....', '.....', '.....', '.....', '.....'],
  // 1: '.' (2 px)
  ['.....', '.....', '.....', '.....', '.....', '..#..', '..#..'],
  // 2: ':' (4 px)
  ['.....', '.....', '..#..', '.....', '.....', '..#..', '.....'],
  // 3: '-' (5 px)
  ['.....', '.....', '.....', '.###.', '.....', '.....', '.....'],
  // 4: '~' (6 px)
  ['.....', '.....', '.##..', '#..#.', '..##.', '.....', '.....'],
  // 5: '+' (7 px)
  ['.....', '..#..', '..#..', '#####', '..#..', '..#..', '.....'],
  // 6: '=' (8 px)
  ['.....', '.....', '.####', '.....', '.####', '.....', '.....'],
  // 7: 'x' (9 px)
  ['.....', '#...#', '.#.#.', '..#..', '.#.#.', '#...#', '.....'],
  // 8: 'o' (10 px)
  ['.....', '.###.', '#...#', '#...#', '#...#', '.###.', '.....'],
  // 9: 'a' (13 px)
  ['.....', '.###.', '....#', '.####', '#...#', '.####', '.....'],
  // 10: '8' (16 px)
  ['.###.', '#...#', '#...#', '.###.', '#...#', '#...#', '.###.'],
  // 11: '#' (20 px)
  ['.#.#.', '#####', '.#.#.', '.#.#.', '#####', '.#.#.', '.....'],
]

export const GLYPH_COUNT = GLYPHS.length

/**
 * Packs the 12 glyphs into a single-row RGBA texture (`72 × 8`), storing
 * each lit pixel as `255` across all channels for crisp NEAREST sampling.
 */
export function build_atlas(): {
  width: number
  height: number
  data: Uint8Array
} {
  const width = GLYPH_COUNT * GLYPH_W
  const height = GLYPH_H
  const data = new Uint8Array(width * height * 4)

  GLYPHS.forEach((rows, glyph) => {
    stamp_glyph(data, width, glyph * GLYPH_W, rows)
  })

  return { width, height, data }
}

function stamp_glyph(
  data: Uint8Array,
  stride: number,
  x0: number,
  rows: readonly string[],
): void {
  rows.forEach((row, y) => {
    stamp_row(data, stride, x0, y, row)
  })
}

function stamp_row(
  data: Uint8Array,
  stride: number,
  x0: number,
  y: number,
  row: string,
): void {
  for (let x = 0; x < row.length; x += 1) {
    if (row[x] === '#') {
      const offset = (y * stride + x0 + x) * 4
      data[offset] = 255
      data[offset + 1] = 255
      data[offset + 2] = 255
      data[offset + 3] = 255
    }
  }
}

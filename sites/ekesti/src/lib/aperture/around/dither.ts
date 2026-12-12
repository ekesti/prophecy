/**
 * The dither steps the pieces around the plate show and go through, as mask
 * images: the ordered 8-by-8 Bayer matrix of the backdrop's scene changes
 * (backdrop/renderer.ts). Step `n` of `STEPS` keeps the cells whose
 * threshold is under n / STEPS, so a piece fills in, or breaks up, in the
 * same ordered clusters as the backdrop.
 */

/**
 * How many steps a piece goes through, from none of it to all of it.
 */
export const STEPS = 16

/**
 * A dither cell's size, in CSS pixels.
 */
export const CELL = 3

/**
 * The 8 × 8 Bayer threshold at a cell: each of 0 to 63/64 once. Built from
 * the 2 × 2 matrix as the backdrop's shader builds it, but with the
 * standard weights, a quarter a level, so every step adds as many cells.
 */
export function bayer(x: number, y: number): number {
  let value = 0
  let weight = 1
  for (let level = 0; level < 3; level += 1) {
    const bx = (x >> level) & 1
    const by = (y >> level) & 1
    value += bayer2(bx, by) * weight
    weight /= 4
  }
  return value
}

/**
 * The 2 × 2 Bayer matrix, as the shader's `bayer2`, scaled to [0, 1).
 */
function bayer2(x: number, y: number): number {
  return ((x ^ y) * 2 + y) / 4
}

/**
 * Each step's mask, as a URL for `mask-image`: an 8 × 8 tile of cells,
 * drawn at the screen's pixel ratio so the cells stay crisp. The first is
 * empty and the last full; neither is used as a mask.
 */
export function dither_masks(ratio: number): string[] {
  const size = 8 * CELL * Math.max(1, Math.round(ratio))
  const cell = size / 8
  const canvas = document.createElement('canvas')
  canvas.width = size
  canvas.height = size
  const context = canvas.getContext('2d')
  if (!context) {
    return []
  }
  return Array.from({ length: STEPS + 1 }, (_, step) => {
    context.clearRect(0, 0, size, size)
    context.fillStyle = '#000'
    for (let index = 0; index < 64; index += 1) {
      const x = index % 8
      const y = Math.floor(index / 8)
      if (bayer(x, y) < step / STEPS) {
        context.fillRect(x * cell, y * cell, cell, cell)
      }
    }
    return `url(${canvas.toDataURL()})`
  })
}

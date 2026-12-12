/**
 * The canvas: a small layout engine for pieces laid around a fixed centre
 * piece. Each region (a rectangle beside the centre) is filled with
 * justified lines, as a justified photo gallery is: every piece states the
 * proportion it would like, the engine picks how many lines the region
 * takes, splits the pieces across them, and stretches each line to the
 * region's full length, so the region is filled edge to edge with pieces of
 * different sizes. A piece can be a stack, whose children share its box
 * across the other way, so the composition is not one row of tiles.
 *
 * Pure arithmetic over rectangles, with no DOM: run it on resize, and place
 * each piece with the rectangle it returns.
 */

export interface Rect {
  x: number
  y: number
  w: number
  h: number
}

/**
 * A piece, or a stack of pieces. `aspect` is the proportion it would like,
 * width over height; lines stretch it a little either way to fill.
 */
export type Node =
  | { id: string; aspect: number }
  | { stack: readonly Node[]; aspect: number }

/**
 * Which way a region's lines run: rows across a wide region, columns down a
 * tall one.
 */
export type Axis = 'row' | 'column'

export interface Region {
  box: Rect
  axis: Axis
  nodes: readonly Node[]
  /**
   * The most lines the region may take. One by default.
   */
  lines?: number
}

/**
 * Lays every region out, and returns each piece's rectangle by its id.
 */
export function compose(
  regions: readonly Region[],
  gap: number,
): Map<string, Rect> {
  const out = new Map<string, Rect>()
  for (const region of regions) {
    justify(region, gap, out)
  }
  return out
}

/**
 * Fills one region with justified lines: of the line counts it may take,
 * the one whose lines stretch their pieces least.
 */
export function justify(
  region: Region,
  gap: number,
  out: Map<string, Rect>,
): void {
  const { box, axis, nodes } = region
  if (empty(region)) {
    return
  }
  const most = Math.min(region.lines ?? 1, nodes.length)
  const options = Array.from({ length: most }, (_, n) =>
    split(nodes, n + 1),
  )
  const costs = options.map((lines) => strain(lines, box, axis, gap))
  const best = options[costs.indexOf(Math.min(...costs))]
  place_lines(best, box, axis, gap, out)
}

/**
 * Whether a region has nothing to lay out, or no room to lay it in.
 */
function empty({ box, nodes }: Region): boolean {
  return !nodes.length || box.w <= 0 || box.h <= 0
}

/**
 * Splits the nodes, in order, into `count` lines of about equal length.
 */
function split(nodes: readonly Node[], count: number): Node[][] {
  const total = nodes.reduce((sum, node) => sum + node.aspect, 0)
  const lines: Node[][] = [[]]
  let run = 0
  for (const node of nodes) {
    const line = lines[lines.length - 1]
    const due = (total * lines.length) / count
    if (
      line.length &&
      run + node.aspect / 2 > due &&
      lines.length < count
    ) {
      lines.push([node])
    } else {
      line.push(node)
    }
    run += node.aspect
  }
  return lines
}

/**
 * How far a line's pieces are stretched or squeezed from the proportions
 * they asked for, summed over the lines: 0 when every piece fits as it
 * would like.
 */
function strain(
  lines: readonly Node[][],
  box: Rect,
  axis: Axis,
  gap: number,
): number {
  const { along, across } = lengths(box, axis)
  const thick = (across - gap * (lines.length - 1)) / lines.length
  return lines.reduce((sum, line) => {
    const natural = line.reduce(
      (run, node) => run + extent(node, thick, axis),
      0,
    )
    const room = along - gap * (line.length - 1)
    return sum + Math.abs(Math.log(room / natural)) * line.length
  }, 0)
}

/**
 * A region's length along its lines, and across them.
 */
function lengths(box: Rect, axis: Axis): { along: number; across: number } {
  return axis === 'row'
    ? { along: box.w, across: box.h }
    : { along: box.h, across: box.w }
}

/**
 * A node's natural length along a line whose thickness is `thick`.
 */
function extent(node: Node, thick: number, axis: Axis): number {
  return axis === 'row' ? node.aspect * thick : thick / node.aspect
}

/**
 * Places each line across the region, and each node along its line,
 * stretched so the line fills the region's length exactly.
 */
function place_lines(
  lines: readonly Node[][],
  box: Rect,
  axis: Axis,
  gap: number,
  out: Map<string, Rect>,
): void {
  const { along, across } = lengths(box, axis)
  const thick = (across - gap * (lines.length - 1)) / lines.length
  lines.forEach((line, index) => {
    const natural = line.map((node) => extent(node, thick, axis))
    const room = along - gap * (line.length - 1)
    const sum = natural.reduce((run, length) => run + length, 0)
    let at = 0
    line.forEach((node, n) => {
      const length = (natural[n] * room) / sum
      const offset = index * (thick + gap)
      const rect =
        axis === 'row'
          ? { x: box.x + at, y: box.y + offset, w: length, h: thick }
          : { x: box.x + offset, y: box.y + at, w: thick, h: length }
      place(node, rect, axis, gap, out)
      at += length + gap
    })
  })
}

/**
 * Places a node in its rectangle: a piece takes it whole; a stack lays its
 * children out across the other way, as one line filling the rectangle.
 */
function place(
  node: Node,
  rect: Rect,
  axis: Axis,
  gap: number,
  out: Map<string, Rect>,
): void {
  if ('id' in node) {
    out.set(node.id, rect)
    return
  }
  const turned: Axis = axis === 'row' ? 'column' : 'row'
  place_lines([[...node.stack]], rect, turned, gap, out)
}

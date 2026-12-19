/**
 * Plans a `::blueprint` drawing from its TOML data: every position is in
 * grid units, and this turns them into SVG geometry. Pure, so the server
 * draws the whole figure and tests can check it.
 */

/**
 * One grid unit, in SVG pixels.
 */
export const UNIT = 20
/**
 * Room around the field for strokes, arrowheads and labels at its edge.
 */
export const MARGIN = 16

const CORNER = 6
const COS = Math.cos(Math.PI / 6)
const SIN = Math.sin(Math.PI / 6)

export type Point = readonly [number, number]
export type Side = 'n' | 'e' | 's' | 'w'
export type Fill = 'none' | 'hatch' | 'dots' | 'grid' | 'solid' | 'accent'

export interface PartSpec {
  readonly id?: string
  /**
   * `box` (default), `circle`, `region` (a dashed frame), `bar` (a span on
   * a timeline) or `label` (text alone, such as a lane name).
   */
  readonly kind?: 'box' | 'circle' | 'region' | 'bar' | 'label'
  readonly at: Point
  readonly size?: Point
  readonly label?: string
  readonly note?: string
  readonly fill?: Fill
  readonly accent?: boolean
  /**
   * Height above the plane, in the isometric projection.
   */
  readonly z?: number
}

export interface LinkSpec {
  /**
   * A part id, optionally with a side and a place along it, from 0 to 1:
   * `gpu`, `gpu.w` or `host.s:0.25`.
   */
  readonly from: string
  readonly to: string
  readonly via?: readonly Point[]
  /**
   * `line` (default), `dashed`, or `signal` (a pulse runs along it).
   */
  readonly style?: 'line' | 'dashed' | 'signal'
  readonly label?: string
  readonly arrow?: boolean
  /**
   * Isometric only: the point on the plates where the link drops straight
   * down from one plate to another, through any between them.
   */
  readonly at?: Point
}

export interface DimSpec {
  readonly from: Point
  readonly to: Point
  readonly label?: string
  /**
   * Distance of the dimension line from the measured points, in units.
   */
  readonly offset?: number
  readonly accent?: boolean
}

export interface NoteSpec {
  /**
   * A part id or a point.
   */
  readonly to: string | Point
  readonly at: Point
  readonly text: string
  readonly n?: number | string
}

export interface MarkSpec {
  /**
   * `orbit` (a dashed circle), `target`, `cross` or `axis`.
   */
  readonly kind: 'orbit' | 'target' | 'cross' | 'axis'
  readonly at: Point
  readonly r?: number
  readonly to?: Point
  readonly ticks?: number
  readonly labels?: readonly string[]
  readonly accent?: boolean
}

export interface BlueprintSpec {
  /**
   * Columns and rows of the field, in units.
   */
  readonly grid?: Point
  readonly projection?: 'plan' | 'iso'
  /**
   * Where the isometric origin sits, in units.
   */
  readonly origin?: Point
  readonly parts?: readonly PartSpec[]
  readonly wires?: readonly LinkSpec[]
  readonly dims?: readonly DimSpec[]
  readonly notes?: readonly NoteSpec[]
  readonly marks?: readonly MarkSpec[]
}

export interface Rect {
  readonly x: number
  readonly y: number
  readonly w: number
  readonly h: number
}

export interface PlannedPart {
  readonly key: string
  readonly spec: PartSpec
  readonly kind: NonNullable<PartSpec['kind']>
  readonly fill: Fill
  readonly rect: Rect
  /**
   * Isometric only: the transform that lays the part on its plane.
   */
  readonly plane?: string
  /**
   * Isometric only: the slab under the top face.
   */
  readonly drop?: number
}

export interface PlannedLink {
  readonly key: string
  readonly d: string
  readonly style: NonNullable<LinkSpec['style']>
  readonly arrow: boolean
  readonly ends: readonly [string, string]
  readonly label?: string
  readonly labelAt?: Point
  /**
   * Isometric only: the plate to draw the link under, its upper end.
   */
  readonly under?: string
}

export interface PlannedDim {
  readonly key: string
  readonly line: readonly [Point, Point]
  readonly extensions: readonly (readonly [Point, Point])[]
  readonly label?: string
  readonly labelAt: Point
  readonly vertical: boolean
  readonly accent: boolean
}

export interface PlannedNote {
  readonly key: string
  readonly target: Point
  readonly anchor: Point
  readonly text: string
  readonly n?: string
  readonly part?: string
  readonly flip: boolean
}

export interface PlannedMark {
  readonly key: string
  readonly kind: MarkSpec['kind']
  readonly at: Point
  readonly r: number
  readonly to?: Point
  readonly ticks: readonly { readonly at: Point; readonly label?: string }[]
  readonly accent: boolean
}

export interface Blueprint {
  readonly width: number
  readonly height: number
  readonly field: Rect
  readonly iso: boolean
  readonly parts: readonly PlannedPart[]
  readonly wires: readonly PlannedLink[]
  readonly dims: readonly PlannedDim[]
  readonly notes: readonly PlannedNote[]
  readonly marks: readonly PlannedMark[]
}

const px = (value: number): number => MARGIN + value * UNIT

const to_px = ([x, y]: Point): Point => [px(x), px(y)]

function part_rect(spec: PartSpec): Rect {
  const [w, h] = spec.size ?? [4, 2]
  const [x, y] = spec.at

  return { x: px(x), y: px(y), w: w * UNIT, h: h * UNIT }
}

/**
 * Isometric: a plane point at height `z`, in SVG pixels.
 */
export function iso_point([x, y]: Point, z: number, origin: Point): Point {
  const [ox, oy] = to_px(origin)

  return [ox + (x - y) * COS * UNIT, oy + ((x + y) * SIN - z) * UNIT]
}

function iso_part(
  spec: PartSpec,
  origin: Point,
): Pick<PlannedPart, 'rect' | 'plane' | 'drop'> {
  const [w, d] = spec.size ?? [6, 6]
  const z = spec.z ?? 0
  const [ox, oy] = iso_point([0, 0], z, origin)
  const plane = `translate(${round(ox)} ${round(oy)}) matrix(${round(COS)} ${round(SIN)} ${round(-COS)} ${round(SIN)} 0 0)`
  const [x, y] = spec.at

  return {
    rect: { x: x * UNIT, y: y * UNIT, w: w * UNIT, h: d * UNIT },
    plane,
    drop: 0.45 * UNIT,
  }
}

function round(value: number): number {
  return Math.round(value * 1000) / 1000
}

/**
 * A field when it has a value, and nothing otherwise, for spreading.
 */
function optional<Key extends string, Value>(
  key: Key,
  value: Value | undefined,
): Partial<Record<Key, Value>> {
  return value === undefined || value === ''
    ? {}
    : ({ [key]: value } as Record<Key, Value>)
}

function plan_part(
  spec: PartSpec,
  index: number,
  iso: boolean,
  origin: Point,
): PlannedPart {
  const { id, kind, fill } = {
    id: `part-${index}`,
    kind: 'box' as const,
    fill: spec.accent ? ('accent' as const) : ('none' as const),
    ...spec,
  }
  const shape = iso ? iso_part(spec, origin) : { rect: part_rect(spec) }

  return { key: id, spec, kind, fill, ...shape }
}

/**
 * Where notes and wires meet a part: its rectangle, or for an isometric
 * plate the east corner of its top face.
 */
function screen_box(part: PlannedPart, origin: Point): Rect {
  if (!part.plane) {
    return part.rect
  }
  const [x, y] = part.spec.at
  const [w] = part.spec.size ?? [6, 6]
  const [cx, cy] = iso_point([x + w, y], part.spec.z ?? 0, origin)

  return { x: cx, y: cy, w: 0, h: 0 }
}

const center = (rect: Rect): Point => [
  rect.x + rect.w / 2,
  rect.y + rect.h / 2,
]

/**
 * A point on one side of a rectangle: its middle, or `along` the way from
 * its top or left end.
 */
export function side_point(rect: Rect, side: Side, along = 0.5): Point {
  const x = rect.x + rect.w * along
  const y = rect.y + rect.h * along
  const points: Record<Side, Point> = {
    n: [x, rect.y],
    e: [rect.x + rect.w, y],
    s: [x, rect.y + rect.h],
    w: [rect.x, y],
  }

  return points[side]
}

/**
 * The side of `from` that faces `to`.
 */
export function facing(from: Rect, to: Rect): Side {
  const [fx, fy] = center(from)
  const [tx, ty] = center(to)
  const dx = tx - fx
  const dy = ty - fy

  if (Math.abs(dx) >= Math.abs(dy)) {
    return dx >= 0 ? 'e' : 'w'
  }
  return dy >= 0 ? 's' : 'n'
}

const horizontal = (side: Side): boolean => side === 'e' || side === 'w'

/**
 * An orthogonal route between two sides: straight, one elbow or two.
 */
export function route(
  start: Point,
  start_side: Side,
  end: Point,
  end_side: Side,
): Point[] {
  const [sx, sy] = start
  const [ex, ey] = end

  if (sx === ex || sy === ey) {
    return [start, end]
  }
  const mx = (sx + ex) / 2
  const my = (sy + ey) / 2
  /* Keyed by whether each end leaves sideways: h(orizontal) or v. */
  const bends: Record<string, Point[]> = {
    hh: [
      [mx, sy],
      [mx, ey],
    ],
    vv: [
      [sx, my],
      [ex, my],
    ],
    hv: [[ex, sy]],
    vh: [[sx, ey]],
  }
  const key = `${axis(start_side)}${axis(end_side)}`

  return [start, ...(bends[key] ?? []), end]
}

const axis = (side: Side): 'h' | 'v' => (horizontal(side) ? 'h' : 'v')

const distance = ([ax, ay]: Point, [bx, by]: Point): number =>
  Math.hypot(bx - ax, by - ay)

function toward(from: Point, to: Point, length: number): Point {
  const total = distance(from, to)
  const t = total === 0 ? 0 : Math.min(1, length / total)

  return [from[0] + (to[0] - from[0]) * t, from[1] + (to[1] - from[1]) * t]
}

const fmt = ([x, y]: Point): string => `${round(x)} ${round(y)}`

/**
 * A polyline as a path, its corners rounded.
 */
export function rounded_path(points: readonly Point[]): string {
  const [first] = points
  if (!first) {
    return ''
  }
  const segments = points.slice(1, -1).map((corner, index) => {
    const before = points[index] ?? corner
    const after = points[index + 2] ?? corner
    const radius = Math.min(
      CORNER,
      distance(before, corner) / 2,
      distance(corner, after) / 2,
    )

    return `L ${fmt(toward(corner, before, radius))} Q ${fmt(corner)} ${fmt(toward(corner, after, radius))}`
  })
  const last = points.at(-1) ?? first

  return [`M ${fmt(first)}`, ...segments, `L ${fmt(last)}`].join(' ')
}

/**
 * The middle of the longest segment, where a link's label sits.
 */
function label_point(points: readonly Point[]): Point {
  const segments = points
    .slice(1)
    .map((point, index): [Point, Point] => [points[index] ?? point, point])
  const [[ax, ay], [bx, by]] = segments.reduce((best, segment) =>
    distance(segment[0], segment[1]) > distance(best[0], best[1])
      ? segment
      : best,
  )

  return [(ax + bx) / 2, (ay + by) / 2]
}

interface Ref {
  readonly id: string
  readonly side?: Side
  readonly along?: number
}

function parse_along(value: string | undefined): number | undefined {
  const along = Number(value)

  return value && along >= 0 && along <= 1 ? along : undefined
}

function parse_ref(ref: string): Ref {
  const dot = ref.indexOf('.')
  const [id, place] =
    dot < 0 ? [ref, ''] : [ref.slice(0, dot), ref.slice(dot + 1)]
  const [side = '', along] = place.split(':')

  return side.length === 1 && 'nesw'.includes(side)
    ? { id, side: side as Side, ...optional('along', parse_along(along)) }
    : { id }
}

const box_at = ([x, y]: Point): Rect => ({ x, y, w: 0, h: 0 })

/**
 * What each end of a link faces: its first `via` point, or the far part.
 */
function aims(
  a: Rect,
  b: Rect,
  via: readonly Point[],
): readonly [Rect, Rect] {
  const [head, tail] = [via[0], via.at(-1)]

  return head && tail ? [box_at(head), box_at(tail)] : [b, a]
}

/**
 * The point where a link leaves a part, and the side it leaves by.
 */
function exit(rect: Rect, ref: Ref, aim: Rect): readonly [Point, Side] {
  const side = ref.side ?? facing(rect, aim)

  return [side_point(rect, side, ref.along), side]
}

/**
 * The points of a link: through its `via` points, or routed.
 */
function link_points(
  a: Rect,
  b: Rect,
  from: Ref,
  to: Ref,
  via: readonly Point[],
): Point[] {
  const [aim_a, aim_b] = aims(a, b, via)
  const [start, start_side] = exit(a, from, aim_a)
  const [end, end_side] = exit(b, to, aim_b)

  return via.length > 0
    ? [start, ...via, end]
    : route(start, start_side, end, end_side)
}

function plan_link(
  spec: LinkSpec,
  index: number,
  boxes: ReadonlyMap<string, Rect>,
): PlannedLink | undefined {
  const { style, arrow, via } = {
    style: 'line' as const,
    arrow: true,
    via: [] as readonly Point[],
    ...spec,
  }
  const from = parse_ref(spec.from)
  const to = parse_ref(spec.to)
  const a = boxes.get(from.id)
  const b = boxes.get(to.id)

  if (!a || !b) {
    return undefined
  }
  const points = link_points(a, b, from, to, via.map(to_px))

  return {
    key: `link-${index}`,
    d: rounded_path(points),
    style,
    arrow,
    ends: [from.id, to.id],
    ...optional('label', spec.label),
    ...(spec.label ? { labelAt: label_point(points) } : {}),
  }
}

function plan_dim(spec: DimSpec, index: number): PlannedDim {
  const { offset, accent } = { offset: 1, accent: false, ...spec }
  const [ax, ay] = to_px(spec.from)
  const [bx, by] = to_px(spec.to)
  const vertical = Math.abs(bx - ax) < Math.abs(by - ay)
  const shift = offset * UNIT
  const [a, b]: [Point, Point] = vertical
    ? [
        [ax + shift, ay],
        [ax + shift, by],
      ]
    : [
        [ax, ay + shift],
        [bx, ay + shift],
      ]

  return {
    key: `dim-${index}`,
    line: [a, b],
    extensions: [
      [[ax, ay], a],
      [[bx, by], b],
    ],
    ...optional('label', spec.label),
    labelAt: [(a[0] + b[0]) / 2, (a[1] + b[1]) / 2],
    vertical,
    accent,
  }
}

/**
 * The point of a rectangle closest to `point`.
 */
function nearest(rect: Rect, [x, y]: Point): Point {
  return [
    Math.min(Math.max(x, rect.x), rect.x + rect.w),
    Math.min(Math.max(y, rect.y), rect.y + rect.h),
  ]
}

/**
 * Where a note points: the nearest edge of its part, or its point.
 */
function note_target(
  to: NoteSpec['to'],
  anchor: Point,
  boxes: ReadonlyMap<string, Rect>,
): Point {
  if (typeof to !== 'string') {
    return to_px(to)
  }
  const box = boxes.get(to)

  return box ? nearest(box, anchor) : anchor
}

function plan_note(
  spec: NoteSpec,
  index: number,
  boxes: ReadonlyMap<string, Rect>,
): PlannedNote {
  const anchor = to_px(spec.at)
  const target = note_target(spec.to, anchor, boxes)
  const part = typeof spec.to === 'string' ? spec.to : undefined

  return {
    key: `note-${index}`,
    target,
    anchor,
    text: spec.text,
    ...optional('n', spec.n === undefined ? undefined : String(spec.n)),
    ...optional('part', part),
    flip: target[0] > anchor[0],
  }
}

/**
 * Ticks spread evenly from `at` to `to`, ends included.
 */
function axis_ticks(
  at: Point,
  to: Point | undefined,
  count: number,
  labels: readonly string[],
): PlannedMark['ticks'] {
  if (!to || count <= 0) {
    return []
  }
  return Array.from({ length: count + 1 }, (_, step) => ({
    at: lerp(at, to, step / count),
    ...optional('label', labels[step]),
  }))
}

const lerp = ([ax, ay]: Point, [bx, by]: Point, t: number): Point => [
  ax + (bx - ax) * t,
  ay + (by - ay) * t,
]

function plan_mark(spec: MarkSpec, index: number): PlannedMark {
  const { r, ticks, labels, accent } = {
    r: 1,
    ticks: 0,
    labels: [] as readonly string[],
    accent: false,
    ...spec,
  }
  const at = to_px(spec.at)
  const to = spec.to ? to_px(spec.to) : undefined

  return {
    key: `mark-${index}`,
    kind: spec.kind,
    at,
    r: r * UNIT,
    ...optional('to', to),
    ticks: axis_ticks(at, to, ticks, labels),
    accent,
  }
}

/**
 * Isometric: a link dropping from under one plate onto the face of another,
 * drawn beneath the upper plate and over everything below it.
 */
const height = (part: PartSpec): number => part.z ?? 0

/**
 * Where a riser meets a plate: under the upper one, on top of the lower.
 */
function riser_end(
  part: PartSpec,
  upper: PartSpec,
  at: Point,
  origin: Point,
): Point {
  return iso_point(at, height(part) - (part === upper ? 0.45 : 0), origin)
}

function plates_of(
  spec: LinkSpec,
  plates: ReadonlyMap<string, PartSpec>,
): readonly [PartSpec, PartSpec, Point] | undefined {
  const a = plates.get(parse_ref(spec.from).id)
  const b = plates.get(parse_ref(spec.to).id)

  return a && b && spec.at ? [a, b, spec.at] : undefined
}

function plan_riser(
  spec: LinkSpec,
  index: number,
  plates: ReadonlyMap<string, PartSpec>,
  origin: Point,
): PlannedLink | undefined {
  const found = plates_of(spec, plates)

  if (!found) {
    return undefined
  }
  const [a, b, at] = found
  const upper = height(a) >= height(b) ? a : b
  const start = riser_end(a, upper, at, origin)
  const end = riser_end(b, upper, at, origin)
  const { style, arrow } = { style: 'line' as const, arrow: true, ...spec }

  return {
    key: `link-${index}`,
    d: `M ${fmt(start)} L ${fmt(end)}`,
    style,
    arrow,
    ends: [parse_ref(spec.from).id, parse_ref(spec.to).id],
    ...optional('label', spec.label),
    ...(spec.label ? { labelAt: lerp(start, end, 0.5) } : {}),
    under: upper === a ? parse_ref(spec.from).id : parse_ref(spec.to).id,
  }
}

const EMPTY = {
  grid: [40, 16] as Point,
  parts: [] as readonly PartSpec[],
  wires: [] as readonly LinkSpec[],
  dims: [] as readonly DimSpec[],
  notes: [] as readonly NoteSpec[],
  marks: [] as readonly MarkSpec[],
}

export function plan_blueprint(spec: BlueprintSpec): Blueprint {
  const full = { ...EMPTY, ...spec }
  const [cols, rows] = full.grid
  const iso = spec.projection === 'iso'
  const origin = spec.origin ?? [cols / 2, 2]
  const parts = full.parts.map((part, index) =>
    plan_part(part, index, iso, origin),
  )
  const boxes = new Map(
    parts.map((part) => [part.key, screen_box(part, origin)] as const),
  )
  /* Isometric plates are wired by risers dropping between them. */
  const plates = new Map(
    full.parts.flatMap((part) =>
      part.id ? [[part.id, part] as const] : [],
    ),
  )
  const wires = full.wires.flatMap((link, index) => {
    const planned = iso
      ? plan_riser(link, index, plates, origin)
      : plan_link(link, index, boxes)

    return planned ? [planned] : []
  })

  return {
    width: cols * UNIT + 2 * MARGIN,
    height: rows * UNIT + 2 * MARGIN,
    field: { x: MARGIN, y: MARGIN, w: cols * UNIT, h: rows * UNIT },
    iso,
    parts,
    wires,
    dims: full.dims.map(plan_dim),
    notes: full.notes.map((note, index) => plan_note(note, index, boxes)),
    marks: full.marks.map(plan_mark),
  }
}

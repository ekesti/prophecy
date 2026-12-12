import { PLATE } from '#lib/brand/mark.ts'

/**
 * The gate: the plate fills 7.5–92.5% of the height, centred on the K's
 * negative space and the hole (x 124 to 362), narrowed to fit tall screens.
 * The page stylesheet places the plate with the same numbers, in `--u`.
 */
const GATE = {
  x: 243,
  y: 80,
  span: 238,
  height: 0.85,
  width: 0.92,
} as const

/**
 * The index: the reel stepped back so the film can be seen running through
 * the hole. The plate fills about a third of the height, centred on the
 * hole (x 198 to 362), narrowed so the plate's right end stays on a narrow
 * screen.
 */
const INDEX = {
  x: 280,
  y: 80,
  height: 0.32,
  width: 0.94,
} as const

/**
 * The film strip, in plate units, in the proportions of 35 mm stock. Each
 * frame is the hole's box, 164 × 136; a frame line runs between frames, and
 * the rails either side carry four perforations a frame, one on each frame
 * line, with the edge print between them. The film is seen only above and
 * below the plate, so its rails may run wider than the hole. The leader and
 * tail run on past the screen whichever frame is in the gate.
 */
export const FILM = {
  rail: 30,
  line: 16,
  pitch: 152,
  lead: 480,
} as const

/**
 * The mark's height on screen, in pixels, before it grows.
 */
const MARK = 56

export interface Pose {
  /**
   * Pixels per plate unit.
   */
  s: number
  /**
   * The plate point at the centre of the screen.
   */
  x: number
  y: number
}

export type PoseName = 'mark' | 'full' | 'gate' | 'index'

const POSES: Record<PoseName, (width: number, height: number) => Pose> = {
  // Lead alone at the centre, small.
  mark: (width, height) => {
    const fit = (width * 0.8 * PLATE.height) / PLATE.width
    const s = Math.min(MARK, height * 0.08, fit) / PLATE.height
    return { s, x: PLATE.lead / 2, y: 80 }
  },
  // Full at the mark's size, centred on the plate: Lead unfolded, not yet grown.
  full: (width, height) => ({
    ...POSES.mark(width, height),
    x: PLATE.width / 2,
  }),
  // The resting composition.
  gate: (width, height) => ({
    s: Math.min(
      (height * GATE.height) / PLATE.height,
      (width * GATE.width) / GATE.span,
    ),
    x: GATE.x,
    y: GATE.y,
  }),
  // The index: stepped back around the hole, the film in view.
  index: (width, height) => ({
    s: Math.min(
      (height * INDEX.height) / PLATE.height,
      (width * INDEX.width) / (2 * (PLATE.width - INDEX.x)),
    ),
    x: INDEX.x,
    y: INDEX.y,
  }),
}

/**
 * A named pose for a screen size. Computed on demand, so a resize never
 * strands an animation.
 */
export function pose(name: PoseName, width: number, height: number): Pose {
  return POSES[name](width, height)
}

/**
 * The pan's ends, in plate units from the gate's resting place, and half
 * the screen's width in the same units.
 */
export interface PanRange {
  lo: number
  hi: number
  half: number
}

/**
 * How far the plate may pan sideways at the gate, in plate units from its
 * resting place: the plate runs off the screen's right on most screens, and
 * may crop the E on the left. Panning stops a little past either end, and
 * not at all where the whole plate fits.
 */
export function pan_range(width: number, height: number): PanRange {
  const half = width / (2 * pose('gate', width, height).s)
  const margin = 12
  return {
    lo: Math.min(0, half - margin - GATE.x),
    hi: Math.max(0, PLATE.width + margin - half - GATE.x),
    half,
  }
}

/**
 * The plate's x at the centre of the screen at the gate, before panning.
 */
export const GATE_X = GATE.x

/**
 * The three minimap stops: leftmost (E), the default gate (KE), and
 * rightmost (STI).
 */
export type Stage = 'left' | 'center' | 'right'

export const STAGES: readonly Stage[] = ['left', 'center', 'right']

/**
 * The plate pan for a minimap stage, in plate units from the resting gate.
 */
export function stage_pan(stage: Stage, range: PanRange): number {
  return { left: range.lo, center: 0, right: range.hi }[stage]
}

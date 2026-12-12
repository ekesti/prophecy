import { PLATE } from '#lib/brand/mark.ts'

/**
 * The gate: the plate fills 7.5–92.5% of the height, centred on the K's
 * negative space and the hole (x 124 to 362), narrowed to fit tall screens.
 * The page stylesheet places the plate with the same numbers, in `--u` and
 * `--ox`.
 */
const GATE = {
  x: 243,
  y: 80,
  span: 238,
  height: 0.85,
  width: 0.92,
} as const

/**
 * The step back: the plate whole, so what is around it can be seen, and the
 * film run through the hole. The plate fills about a third of the height,
 * centred on the hole (x 198 to 362), narrowed so the plate's ends stay on
 * a narrow screen.
 */
const BACK = {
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

export type PoseName = 'mark' | 'full' | 'gate' | 'back' | 'canvas'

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
  // Stepped back around the hole: the plate whole, what is around it in view.
  back: (width, height) => ({
    s: Math.min(
      (height * BACK.height) / PLATE.height,
      (width * BACK.width) / (2 * (PLATE.width - BACK.x)),
    ),
    x: BACK.x,
    y: BACK.y,
  }),
  // The step back at the same scale, centred on the whole plate: what is
  // around it is laid out evenly on both sides. The index stays centred on
  // the hole, where the film runs.
  canvas: (width, height) => ({
    ...POSES.back(width, height),
    x: PLATE.width / 2,
  }),
}

/**
 * A named pose for a screen size. Computed on demand, so a resize never
 * strands an animation.
 */
export function pose(name: PoseName, width: number, height: number): Pose {
  return POSES[name](width, height)
}

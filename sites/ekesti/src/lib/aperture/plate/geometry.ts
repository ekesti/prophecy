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

export const PHONE_MARGIN = 12

/**
 * Whether the viewport is a portrait phone where rotating the Gate 90°
 * clockwise lets the K+E aperture fill the vertical screen instead of
 * shrinking to a narrow horizontal strip.
 */
export function portrait(width: number, height: number): boolean {
  return width > 0 && width < 680 && width * 23 <= height * 20
}

function compact_band(width: number, height: number): number {
  if (width < 680) {
    return Math.max(44, Math.min(60, height * 0.1 - 12))
  }
  if (height < 580) {
    return 44
  }
  return 0
}

function phone_span(width: number): number {
  return Math.max(1, width - 2 * PHONE_MARGIN)
}

export function band_height(width: number, height: number): number {
  return (
    compact_band(width, height) ||
    Math.min(height / 2 - 80 * pose('gate', width, height).s, 76)
  )
}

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
  /**
   * Clockwise rotation of the plate about the screen's centre, in degrees.
   */
  r: number
}

export type PoseName = 'mark' | 'full' | 'gate' | 'back' | 'canvas'

const POSES: Record<PoseName, (width: number, height: number) => Pose> = {
  // Lead alone at the centre, small.
  mark: (width, height) => {
    const fit = (width * 0.8 * PLATE.height) / PLATE.width
    const s = Math.min(MARK, height * 0.08, fit) / PLATE.height
    return { s, x: PLATE.lead / 2, y: 80, r: 0 }
  },
  // Full at the mark's size, centred on the plate: Lead unfolded, not yet grown.
  full: (width, height) => ({
    ...POSES.mark(width, height),
    x: PLATE.width / 2,
  }),
  // The resting composition: horizontal on wide screens, turned 90° clockwise
  // on portrait phones so K sits above the E hole at full vertical presence.
  gate: (width, height) => {
    const room = Math.max(1, height - 2 * compact_band(width, height))
    if (portrait(width, height)) {
      return {
        s: Math.min(phone_span(width) / PLATE.height, room / 256),
        x: GATE.x,
        y: GATE.y,
        r: 90,
      }
    }
    return {
      s: Math.min(
        (height * GATE.height) / PLATE.height,
        room / PLATE.height,
        (width * GATE.width) / GATE.span,
      ),
      x: GATE.x,
      y: GATE.y,
      r: 0,
    }
  },
  // Stepped back around the hole for the film index: on portrait phones the
  // outer E/STI ends bleed past the edges so the 35 mm reel stays large and
  // thumb-swipeable.
  back: (width, height) => {
    if (portrait(width, height)) {
      return {
        s: Math.min((height * 0.24) / PLATE.height, (width * 0.48) / 164),
        x: BACK.x,
        y: BACK.y,
        r: 0,
      }
    }
    return {
      s: Math.min(
        (height * BACK.height) / PLATE.height,
        (width * BACK.width) / (2 * (PLATE.width - BACK.x)),
      ),
      x: BACK.x,
      y: BACK.y,
      r: 0,
    }
  },
  // The whole plate centred horizontally in the canvas overview: cards sit
  // evenly around it.
  canvas: (width, height) => ({
    s: Math.min(
      (height * BACK.height) / PLATE.height,
      (portrait(width, height) ? phone_span(width) : width * BACK.width) /
        PLATE.width,
    ),
    x: PLATE.width / 2,
    y: BACK.y,
    r: 0,
  }),
}

/**
 * A named pose for a screen size. Computed on demand, so a resize never
 * strands an animation.
 */
export function pose(name: PoseName, width: number, height: number): Pose {
  return POSES[name](width, height)
}

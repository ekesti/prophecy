/**
 * The two forms of the Ekesti mark, from the source vectors, in a 600 × 160
 * plate space. Lead is E and K; in Full, the K's notch and the second E
 * merge into one large hole: the aperture every transition looks through.
 */

/**
 * Lead: the E with the K cut as a notch. 248 × 160.
 */
export const LEAD =
  'M233.419 0C238.604 5.22991e-10 241.197 -3.06606e-05 242.735 0.675781C246.327 2.25409 248.245 6.20448 247.263 10.0029C246.842 11.6295 245.238 13.667 242.029 17.7412L197.005 74.9141C195.977 76.2194 195.463 76.8724 195.159 77.5518C194.463 79.1095 194.463 80.8905 195.159 82.4482C195.463 83.1276 195.977 83.7806 197.005 85.0859L242.029 142.259C245.238 146.333 246.842 148.37 247.263 149.997C248.245 153.796 246.327 157.746 242.735 159.324C241.197 160 238.604 160 233.419 160H10.96C8.20648 160 6.8295 160 5.70801 159.665C3.12684 158.893 1.1069 156.873 0.334961 154.292C-0.000360818 153.171 0 151.794 0 149.04V25.5615C0 24.5483 -0.000298286 24.0413 0.0605469 23.5508C0.199006 22.4346 0.571515 21.3601 1.15332 20.3975C1.409 19.9745 1.72271 19.5763 2.34961 18.7803L13.8486 4.17871C14.7176 3.07536 15.1519 2.52346 15.6484 2.07324C16.7808 1.04649 18.1842 0.365691 19.6914 0.111328C20.3523 -0.000160929 21.0546 0 22.459 0H233.419ZM26.6162 12C25.9322 12 25.5898 11.9998 25.2656 12.0352C23.8849 12.1858 22.5993 12.811 21.6279 13.8037C21.3999 14.0368 21.1882 14.3059 20.7656 14.8438L13.5898 23.9766C13.2859 24.3634 13.1336 24.557 13.001 24.7568C12.4383 25.6045 12.1008 26.5815 12.0195 27.5957C12.0004 27.8348 12 28.0813 12 28.5732V140.56C12 141.898 12.0002 142.567 12.1064 143.124C12.5676 145.542 14.4584 147.432 16.876 147.894C17.4331 148 18.1025 148 19.4404 148H116.56C117.897 148 118.567 148 119.124 147.894C121.542 147.432 123.432 145.542 123.894 143.124C124 142.567 124 141.898 124 140.56V122.44C124 121.103 124 120.433 123.894 119.876C123.432 117.458 121.542 115.568 119.124 115.106C118.567 115 117.898 115 116.56 115H52.4805C52.0344 115 51.8107 115 51.625 114.965C50.8193 114.811 50.1889 114.181 50.0352 113.375C49.9997 113.189 50 112.966 50 112.52V97.4805C50 97.0344 49.9997 96.8107 50.0352 96.625C50.1889 95.8193 50.8193 95.1889 51.625 95.0352C51.8107 94.9997 52.0344 95 52.4805 95H112.56C113.897 95 114.567 94.9998 115.124 94.8936C117.542 94.4324 119.432 92.5415 119.894 90.124C120 89.5669 120 88.8975 120 87.5596V72.4404C120 71.1025 120 70.4331 119.894 69.876C119.432 67.4585 117.542 65.5676 115.124 65.1064C114.567 65.0002 113.897 65 112.56 65H52.4805C52.0344 65 51.8107 65.0003 51.625 64.9648C50.8193 64.8111 50.1889 64.1807 50.0352 63.375C49.9997 63.1893 50 62.9656 50 62.5195V47.4805C50 47.0344 49.9997 46.8107 50.0352 46.625C50.1889 45.8193 50.8193 45.1889 51.625 45.0352C51.8107 44.9997 52.0344 45 52.4805 45H116.56C117.897 45 118.567 44.9998 119.124 44.8936C121.542 44.4324 123.432 42.5415 123.894 40.124C124 39.5669 124 38.8975 124 37.5596V19.4404C124 18.1025 124 17.4331 123.894 16.876C123.432 14.4584 121.542 12.5676 119.124 12.1064C118.567 12.0002 117.898 12 116.56 12H26.6162Z'

/**
 * Full: EKESTI on one plate. Subpaths: plate, E, hole, ST, I. 600 × 160.
 */
export const FULL =
  'M589.04 0C591.794 0 593.17 -0.000358409 594.292 0.334961C596.873 1.1069 598.893 3.12684 599.665 5.70801C600 6.8295 600 8.20648 600 10.96V149.04C600 151.794 600 153.171 599.665 154.292C598.893 156.873 596.873 158.893 594.292 159.665C593.17 160 591.794 160 589.04 160H10.96C8.20648 160 6.8295 160 5.70801 159.665C3.12684 158.893 1.1069 156.873 0.334961 154.292C-0.000360818 153.171 0 151.794 0 149.04V25.4785C0 24.4869 0.000189498 23.9905 0.0585938 23.5098C0.191539 22.4161 0.548924 21.3612 1.1084 20.4121C1.35425 19.9951 1.65604 19.6015 2.25879 18.8145L13.377 4.2959C14.2451 3.16227 14.6797 2.59537 15.1787 2.13281C16.3167 1.078 17.7372 0.377269 19.2666 0.115234C19.9371 0.000384886 20.6514 0 22.0791 0H589.04ZM26.6162 12C25.9322 12 25.5898 11.9998 25.2656 12.0352C23.8849 12.1858 22.5993 12.811 21.6279 13.8037C21.3999 14.0368 21.1882 14.3059 20.7656 14.8438L13.5898 23.9766C13.2859 24.3634 13.1336 24.557 13.001 24.7568C12.4383 25.6045 12.1008 26.5815 12.0195 27.5957C12.0004 27.8348 12 28.0813 12 28.5732V140.56C12 141.898 12.0002 142.567 12.1064 143.124C12.5676 145.542 14.4584 147.432 16.876 147.894C17.4331 148 18.1025 148 19.4404 148H116.56C117.897 148 118.567 148 119.124 147.894C121.542 147.432 123.432 145.542 123.894 143.124C124 142.567 124 141.898 124 140.56V122.44C124 121.103 124 120.433 123.894 119.876C123.432 117.458 121.542 115.568 119.124 115.106C118.567 115 117.898 115 116.56 115H52.4805C52.0344 115 51.8107 115 51.625 114.965C50.8193 114.811 50.1889 114.181 50.0352 113.375C49.9997 113.189 50 112.966 50 112.52V97.4805C50 97.0344 49.9997 96.8107 50.0352 96.625C50.1889 95.8193 50.8193 95.1889 51.625 95.0352C51.8107 94.9997 52.0344 95 52.4805 95H112.56C113.897 95 114.567 94.9998 115.124 94.8936C117.542 94.4324 119.432 92.5415 119.894 90.124C120 89.5669 120 88.8975 120 87.5596V72.4404C120 71.1025 120 70.4331 119.894 69.876C119.432 67.4585 117.542 65.5676 115.124 65.1064C114.567 65.0002 113.897 65 112.56 65H52.4805C52.0344 65 51.8107 65.0003 51.625 64.9648C50.8193 64.8111 50.1889 64.1807 50.0352 63.375C49.9997 63.1893 50 62.9656 50 62.5195V47.4805C50 47.0344 49.9997 46.8107 50.0352 46.625C50.1889 45.8193 50.8193 45.1889 51.625 45.0352C51.8107 44.9997 52.0344 45 52.4805 45H116.56C117.897 45 118.567 44.9998 119.124 44.8936C121.542 44.4324 123.432 42.5415 123.894 40.124C124 39.5669 124 38.8975 124 37.5596V19.4404C124 18.1025 124 17.4331 123.894 16.876C123.432 14.4584 121.542 12.5676 119.124 12.1064C118.567 12.0002 117.898 12 116.56 12H26.6162ZM253.258 12C251.415 12 249.674 12.847 248.537 14.2969L199.904 76.2969C198.199 78.471 198.199 81.529 199.904 83.7031L248.537 145.703C249.674 147.153 251.415 148 253.258 148H356C359.314 148 362 145.314 362 142V18C362 14.6863 359.314 12 356 12H253.258ZM384.012 12.0117C380.694 12.0054 378 14.6935 378 18.0117V89C378 92.3137 380.686 95 384 95H450C451.105 95 452 95.8954 452 97V113C452 114.105 451.105 115 450 115H384C380.686 115 378 117.686 378 121V142C378 145.314 380.686 148 384 148H484C487.314 148 490 145.314 490 142V71C490 67.6863 487.314 65 484 65H418C416.895 65 416 64.1046 416 63V47.0049C416 45.8985 416.898 45.0023 418.005 45.0049L504.005 45.2051C505.107 45.2078 506 46.1025 506 47.2051V142C506 145.314 508.686 148 512 148H533C536.314 148 539 145.314 539 142V47.2881C539 46.1816 539.898 45.2854 541.005 45.2881L581.985 45.3877C585.305 45.3958 588 42.7071 588 39.3877V18.3906C588 15.0816 585.321 12.3971 582.012 12.3906L384.012 12.0117ZM561 65C557.686 65 555 67.6863 555 71V142C555 145.314 557.686 148 561 148H582C585.314 148 588 145.314 588 142V71C588 67.6863 585.314 65 582 65H561Z'

/**
 * The plate's cuts besides the hole: the E, the ST and the I, as FULL's
 * second, fourth and fifth subpaths.
 */
export const CUTS = FULL.split(/(?=M)/)
  .filter((_, index) => [1, 3, 4].includes(index))
  .join('')

/**
 * The hole alone: the K's notch merged with the second E.
 */
export const HOLE =
  'M253.258 12C251.415 12 249.674 12.847 248.537 14.2969L199.904 76.2969C198.199 78.471 198.199 81.529 199.904 83.7031L248.537 145.703C249.674 147.153 251.415 148 253.258 148H356C359.314 148 362 145.314 362 142V18C362 14.6863 359.314 12 356 12H253.258Z'

export const PLATE = { width: 600, height: 160, lead: 248 } as const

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
 * How far the plate may pan sideways at the gate, in plate units from its
 * resting place: the plate runs off the screen's right on most screens, and
 * may crop the E on the left. Panning stops a little past either end, and
 * not at all where the whole plate fits.
 */
export function pan_range(
  width: number,
  height: number,
): { lo: number; hi: number; half: number } {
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
export function stage_pan(
  stage: Stage,
  range: { lo: number; hi: number },
): number {
  if (stage === 'left') {
    return range.lo
  }
  if (stage === 'right') {
    return range.hi
  }
  return 0
}

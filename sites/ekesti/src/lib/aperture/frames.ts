export type Emblem = 'orbit' | 'modules' | 'folio'
export type Scene = 'none' | 'forest' | 'dusk'

export interface Accent {
  /**
   * Accent on paper, solid keys and focus rings (`--vermilion`).
   */
  on_paper: string
  /**
   * Accent on dark ink: E-arm labels, margin cues and minimap frame
   * (`--vermilion-on-ink`).
   */
  on_ink: string
}

/**
 * A top-level section of the showcase: one frame on the film. Each page
 * draws its text from its frame (page.svelte), and so do its still on the
 * film, the K space, the E ledger and the index's margins.
 */
export interface Frame {
  section: string
  number: string
  name: string
  path: string
  /**
   * A few words on the section, under its name in the index readout.
   */
  note: string
  /**
   * Backdrop scene and matching site accent pair.
   */
  scene: Scene
  accent: Accent
  /**
   * Non-number details for the K card: section category, status, technical
   * emblem, short descriptor lines, station-script seed and colophon line.
   */
  kicker: string
  status: string
  emblem: Emblem
  tags: readonly [string, string, string]
  glyphs: string
  caption: string
  /**
   * The page's title and lines, printed as well on its frame on the film,
   * so the frame reads as its page in miniature.
   */
  title: string
  lines: readonly string[]
  /**
   * Three facts about the section, one for each arm of the plate's E: a
   * label and a short value.
   */
  facts: readonly (readonly [string, string])[]
}

export const FRAMES: readonly Frame[] = [
  {
    section: '',
    number: '01',
    name: 'Index',
    path: '/aperture',
    note: 'The studio',
    scene: 'none',
    accent: { on_paper: '#c8431f', on_ink: '#e07a52' },
    kicker: 'Studio',
    status: 'Open',
    emblem: 'orbit',
    tags: ['Open source', 'Writing tools', 'Public bench'],
    glyphs: 'small tools grown in the open',
    caption: 'Ekesti · Studio',
    title: 'Small tools, grown in the open.',
    lines: ['Ekesti makes open-source tools for writing and publishing.'],
    facts: [
      ['Since', '2024'],
      ['Projects', '4'],
      ['Licence', 'AGPL · MIT'],
    ],
  },
  {
    section: 'projects',
    number: '02',
    name: 'Projects',
    path: '/aperture/projects',
    note: 'Tools in work',
    scene: 'forest',
    accent: { on_paper: '#2d6a4f', on_ink: '#6db892' },
    kicker: 'Catalogue',
    status: 'Active',
    emblem: 'modules',
    tags: ['Incipit · Prophecy', 'Vertin · Comark', 'Svelte · TOML'],
    glyphs: 'incipit prophecy vertin comark',
    caption: 'Ekesti · Tools',
    title: 'Projects',
    lines: ['Incipit', 'Prophecy', 'Vertin', 'Comark TOML'],
    facts: [
      ['Active', '4'],
      ['Built in', 'Svelte · TOML'],
      ['Latest', 'Prophecy'],
    ],
  },
  {
    section: 'writing',
    number: '03',
    name: 'Writing',
    path: '/aperture/writing',
    note: 'Notes and essays',
    scene: 'dusk',
    accent: { on_paper: '#b8561e', on_ink: '#f09a5e' },
    kicker: 'Dispatch',
    status: 'Soon',
    emblem: 'folio',
    tags: ['Notes · Essays', 'Field dispatches', 'Syndicated feed'],
    glyphs: 'notes essays and dispatches',
    caption: 'Ekesti · Feed',
    title: 'Writing',
    lines: ['Nothing here yet.'],
    facts: [
      ['Posts', '0'],
      ['First', 'Soon'],
      ['Feed', 'RSS'],
    ],
  },
]

/**
 * The frame of a section, by its first path segment under /aperture.
 */
export function frame(section: string): Frame {
  const found = FRAMES.find((item) => item.section === section)
  if (!found) {
    throw new Error(`No frame for the section "${section}".`)
  }
  return found
}

/**
 * What the index's margins show of a frame either side of the gate.
 */
export type Neighbour = Pick<
  Frame,
  'number' | 'name' | 'note' | 'lines' | 'facts'
>

/**
 * The film's leader or tail, past its first or last frame, as the index's
 * margins show it.
 */
export function leader(end: 'head' | 'tail'): Neighbour {
  return {
    number: '00',
    name: end === 'head' ? 'Head' : 'Tail',
    note: `${end === 'head' ? 'Start' : 'End'} of the reel`,
    lines: ['Ekesti', `Reel 01 · ${FRAMES.length} frames`],
    facts: [
      ['Frames', String(FRAMES.length)],
      ['Stock', '35 mm'],
      ['Year', '2026'],
    ],
  }
}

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
   * A few words on the section, under its name in the K space.
   */
  note: string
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

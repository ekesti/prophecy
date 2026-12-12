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
 * What fills the K's stem, a different instrument for each scene: one count
 * set as large as the stem allows; a board of entries, each with its state;
 * or a count over a ruled, blank form.
 */
export type Panel =
  | { kind: 'count'; value: string; label: string; note: string }
  | { kind: 'board'; entries: readonly (readonly [string, string])[] }
  | { kind: 'form'; value: string; label: string; note: string }

/**
 * An entry at the foot of a frame's page: a name and a word on it, and
 * where it leads, if anywhere yet.
 */
export interface Item {
  name: string
  detail?: string
  href?: string
}

/**
 * A top-level section of the showcase: one frame on the film. Each page
 * draws its text from its frame (plate/page.svelte), and so do its still on
 * the film, the K, the E and the index's margins.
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
   * The scene's own word, up the E's spine, where the section's name would
   * only repeat the page.
   */
  kicker: string
  /**
   * The K: what fills its stem, and the status on the flag in its upper
   * arm.
   */
  panel: Panel
  status: string
  /**
   * The page in the hole, printed as well on its frame on the film, so the
   * frame reads as its page in miniature: a title, a lead, and up to four
   * entries at its foot.
   */
  title: string
  lead: string
  items: readonly Item[]
  /**
   * Three facts about the section, a label and a short value each: one on
   * each of the E's arms, and in the index's corners.
   */
  facts: readonly (readonly [string, string])[]
}

export const FRAMES: readonly Frame[] = [
  {
    section: '',
    number: '01',
    name: 'Index',
    path: '/',
    note: 'The studio',
    scene: 'none',
    accent: { on_paper: '#c8431f', on_ink: '#e07a52' },
    kicker: 'Studio',
    panel: {
      kind: 'count',
      value: '04',
      label: 'Tools',
      note: 'Built so far',
    },
    status: 'Open',
    title: 'Small tools, grown in the open.',
    lead: 'Ekesti makes open-source tools for writing and publishing.',
    items: [
      { name: 'Open source', detail: 'Public bench' },
      { name: 'Plain text', detail: 'TOML first' },
      { name: 'Small tools', detail: 'Built to keep' },
    ],
    facts: [
      ['Since', '2024'],
      ['Licence', 'AGPL · MIT'],
      ['Built in', 'Svelte · TOML'],
    ],
  },
  {
    section: 'projects',
    number: '02',
    name: 'Projects',
    path: '/projects',
    note: 'Tools in work',
    scene: 'forest',
    accent: { on_paper: '#2d6a4f', on_ink: '#6db892' },
    kicker: 'Catalogue',
    panel: {
      kind: 'board',
      entries: [
        ['Incipit', 'Active'],
        ['Prophecy', 'Latest'],
        ['Vertin', 'Active'],
        ['Comark TOML', 'Active'],
      ],
    },
    status: 'Active',
    title: 'Four tools, one bench.',
    lead: 'Each small, each open, each built in Svelte and TOML.',
    items: [
      { name: 'Svelte', detail: 'Interface' },
      { name: 'TOML', detail: 'Data' },
      { name: 'Open source', detail: 'AGPL · MIT' },
    ],
    facts: [
      ['In work', '4'],
      ['Latest', 'Prophecy'],
      ['Since', '2024'],
    ],
  },
  {
    section: 'writing',
    number: '03',
    name: 'Writing',
    path: '/writing',
    note: 'Notes and essays',
    scene: 'dusk',
    accent: { on_paper: '#b8561e', on_ink: '#f09a5e' },
    kicker: 'Dispatch',
    panel: {
      kind: 'form',
      value: '00',
      label: 'Posts',
      note: 'Filed so far',
    },
    status: 'Soon',
    title: 'Nothing filed yet.',
    lead: 'Notes and essays will land here first, with a feed to follow.',
    items: [{ name: 'RSS feed', detail: 'Soon' }],
    facts: [
      ['Format', 'Notes · Essays'],
      ['First', 'Soon'],
      ['Cadence', 'Unhurried'],
    ],
  },
]

/**
 * The frame of a section, by its first path segment.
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
  'number' | 'name' | 'note' | 'items' | 'facts'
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
    items: [
      { name: 'Ekesti' },
      { name: `Reel 01 · ${FRAMES.length} frames` },
    ],
    facts: [
      ['Frames', String(FRAMES.length)],
      ['Stock', '35 mm'],
      ['Year', '2026'],
    ],
  }
}

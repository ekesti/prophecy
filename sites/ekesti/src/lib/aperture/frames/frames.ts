import type { Component } from 'svelte'

import Ecology from '#lib/ecology/ecology.svelte'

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
   * The K: what fills its stem.
   */
  panel: Panel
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
  /**
   * Miniature cel component drawn on the 35 mm film strip when this frame
   * is not active in the gate. Omit to use the default `plate/page.svelte`,
   * or set `null` for a blank ink cel.
   */
  still?: Component<{ frame: Frame; hidden?: boolean }> | null
}

export const FRAMES: readonly Frame[] = [
  {
    section: '',
    number: '01',
    name: 'Ekesti',
    path: '/',
    note: 'Synthetic Ecology · Lab 01',
    scene: 'none',
    accent: { on_paper: '#c8431f', on_ink: '#e07a52' },
    kicker: 'Ekesti',
    panel: {
      kind: 'count',
      value: '04',
      label: 'Active tools',
      note: 'Open-source bench',
    },
    title: 'Small tools, grown in the open.',
    lead: 'Independent open-source lab building local-first software for writing, publishing and structured docs.',
    items: [
      {
        name: 'Prophecy',
        detail: 'One source, many sites.',
        href: '/projects',
      },
      {
        name: 'Incipit',
        detail: 'A local-first writing bench.',
        href: '/projects',
      },
      {
        name: 'Writing',
        detail: 'Field notes from the lab.',
        href: '/writing',
      },
    ],
    facts: [
      ['Founded', '2024'],
      ['Active', '4 Tools'],
      ['Licence', 'AGPL · MIT'],
    ],
    still: Ecology,
  },
  {
    section: 'projects',
    number: '02',
    name: 'Projects',
    path: '/projects',
    note: 'Seed Vault · Lab 02',
    scene: 'forest',
    accent: { on_paper: '#2d6a4f', on_ink: '#6db892' },
    kicker: 'WORD02',
    panel: {
      kind: 'board',
      entries: [
        ['ENTRY01', 'STATE01'],
        ['ENTRY02', 'STATE02'],
        ['ENTRY03', 'STATE03'],
        ['ENTRY04', 'STATE04'],
      ],
    },
    title: 'Projects',
    lead: 'Open-source tools from the lab.',
    items: [
      { name: 'ITEM04', detail: 'DETAIL04' },
      { name: 'ITEM05', detail: 'DETAIL05' },
      { name: 'ITEM06', detail: 'DETAIL06' },
    ],
    facts: [
      ['TERM04', 'VALUE04'],
      ['TERM05', 'VALUE05'],
      ['TERM06', 'VALUE06'],
    ],
    still: Ecology,
  },
  {
    section: 'writing',
    number: '03',
    name: 'Writing',
    path: '/writing',
    note: 'Cloud Relay · Lab 03',
    scene: 'dusk',
    accent: { on_paper: '#b8561e', on_ink: '#f09a5e' },
    kicker: 'WORD03',
    panel: {
      kind: 'form',
      value: 'N2',
      label: 'LABEL02',
      note: 'CAPTION02',
    },
    title: 'Writing',
    lead: 'Field notes from the lab.',
    items: [{ name: 'ITEM07', detail: 'DETAIL07' }],
    facts: [
      ['TERM07', 'VALUE07'],
      ['TERM08', 'VALUE08'],
      ['TERM09', 'VALUE09'],
    ],
    still: Ecology,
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
  const head = end === 'head'
  return {
    number: '00',
    name: head ? 'NAME04' : 'NAME05',
    note: head ? 'NOTE04' : 'NOTE05',
    items: [{ name: 'ITEM08' }, { name: 'ITEM09' }],
    facts: [
      ['TERM10', 'VALUE10'],
      ['TERM11', 'VALUE11'],
      ['TERM12', 'VALUE12'],
    ],
  }
}

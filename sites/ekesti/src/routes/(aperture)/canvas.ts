import { PHOTOS } from '#lib/aperture/backdrop/scenes.ts'
import type { CanvasSpec } from '#lib/aperture/index.ts'
import type { Member } from '#lib/presets/index.ts'

export interface HomeCanvasData {
  stars: number | null
  members: readonly Member[]
}

/**
 * Home (`/`) stepped-back canvas: focused on who Ekesti is — name/origin,
 * atmosphere, philosophy, teammates, live GitHub stars, doorways to
 * `/projects` and `/writing`, and direct channels at bottom-right.
 */
export function home_canvas({
  stars,
  members,
}: HomeCanvasData): CanvasSpec {
  return {
    layout: {
      above: {
        axis: 'row',
        lines: 1,
        nodes: [
          { id: 'definition', aspect: 1.4 },
          { id: 'photo', aspect: 0.85 },
          { id: 'marquee', aspect: 1.75 },
          { id: 'stars', aspect: 1.55 },
        ],
      },
      below: {
        axis: 'row',
        lines: 1,
        nodes: [
          { id: 'members', aspect: 1.55 },
          { id: 'projects', aspect: 1.2 },
          { id: 'writing', aspect: 1.2 },
          { id: 'channels', aspect: 1.15 },
        ],
      },
      left: {
        axis: 'column',
        lines: 1,
        nodes: [{ id: 'principle', aspect: 0.55 }],
      },
      right: {
        axis: 'column',
        lines: 1,
        nodes: [{ id: 'call', aspect: 0.55 }],
      },
    },
    pieces: {
      definition: {
        preset: 'definition',
        word: 'Ekesti',
        said: '/ɛˈkɛs.ti/',
        kind: 'n.',
        senses: [
          'An independent group exploring software, craft, and open systems.',
          'A quiet bench for work meant to last.',
        ],
      },
      photo: {
        preset: 'photo',
        photo: PHOTOS.forest,
        caption: 'Field · 01',
      },
      marquee: {
        preset: 'marquee',
        line: "Make what isn't.",
        credit: 'Ekesti Labs',
      },
      stars: {
        preset: 'stars',
        count: stars,
        org: 'ekesti',
      },
      principle: {
        preset: 'principle',
        ordinal: '01',
        statement: 'Human scale first.',
        gloss: 'Software meant to be lived with, not raced through.',
      },
      call: {
        preset: 'call',
        name: 'Say hello',
        text: 'Open bench for ideas, craft, and code.',
      },
      members: {
        preset: 'members',
        label: 'Team',
        members,
      },
      projects: {
        preset: 'portal',
        number: '02',
        name: 'Projects',
        note: 'Tools & systems',
        href: '/projects',
        accent: '#6db892',
      },
      writing: {
        preset: 'portal',
        number: '03',
        name: 'Writing',
        note: 'Notes & essays',
        href: '/writing',
        accent: '#f09a5e',
      },
      channels: {
        preset: 'index',
        label: 'Links',
        links: ['GitHub', 'Discussions', 'Email', 'AGPL · MIT'],
      },
    },
  }
}

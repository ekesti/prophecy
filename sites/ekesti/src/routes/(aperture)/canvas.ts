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
        nodes: [{ id: 'geometry', aspect: 0.55 }],
      },
      right: {
        axis: 'column',
        lines: 1,
        nodes: [{ id: 'call', aspect: 0.55 }],
      },
    },
    medium: {
      above: {
        axis: 'row',
        lines: 2,
        nodes: [
          { id: 'definition', aspect: 1.7 },
          { id: 'stars', aspect: 1.35 },
          { id: 'marquee', aspect: 2.2 },
          { id: 'photo', aspect: 0.9 },
        ],
      },
      below: {
        axis: 'row',
        lines: 2,
        nodes: [
          { id: 'members', aspect: 1.75 },
          { id: 'projects', aspect: 1.25 },
          { id: 'writing', aspect: 1.25 },
          { id: 'channels', aspect: 1.45 },
        ],
      },
      left: { axis: 'column', lines: 1, nodes: [] },
      right: { axis: 'column', lines: 1, nodes: [] },
    },
    compact: {
      above: {
        axis: 'column',
        lines: 1,
        nodes: [
          {
            aspect: 2,
            stack: [
              { id: 'definition', aspect: 1.8 },
              { id: 'stars', aspect: 1 },
            ],
          },
          { id: 'marquee', aspect: 4.1 },
        ],
      },
      below: {
        axis: 'column',
        lines: 1,
        nodes: [
          { id: 'members', aspect: 4.3 },
          {
            aspect: 2.85,
            stack: [
              { id: 'projects', aspect: 1.4 },
              { id: 'writing', aspect: 1.4 },
            ],
          },
          { id: 'channels', aspect: 5.1 },
        ],
      },
      left: { axis: 'column', lines: 1, nodes: [] },
      right: { axis: 'column', lines: 1, nodes: [] },
    },
    short: {
      above: {
        axis: 'row',
        lines: 1,
        nodes: [
          { id: 'definition', aspect: 1.5 },
          { id: 'stars', aspect: 1 },
          { id: 'members', aspect: 1.7 },
        ],
      },
      below: {
        axis: 'row',
        lines: 1,
        nodes: [
          { id: 'projects', aspect: 1 },
          { id: 'writing', aspect: 1 },
          { id: 'channels', aspect: 1.65 },
        ],
      },
      left: { axis: 'column', lines: 1, nodes: [] },
      right: { axis: 'column', lines: 1, nodes: [] },
    },
    pieces: {
      definition: {
        preset: 'definition',
        word: 'Ekesti',
        said: '/eˈkes.ti/',
        kind: 'eo. v.',
        senses: [
          'To come into being; to begin to exist (Esperanto).',
          'An independent group exploring software, craft, and open systems.',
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
        lines: [
          'OPEN SYSTEMS · QUIET CLARITY · WORK MEANT TO LAST ·',
          'HUMAN SCALE · SOFTWARE & CRAFT · INDEPENDENT LAB ·',
          "MAKE WHAT ISN'T · EKESTI LABS · MAKE WHAT ISN'T ·",
        ],
        credit: 'Ekesti Labs',
      },
      stars: {
        preset: 'stars',
        count: stars,
        org: 'ekesti',
      },
      geometry: {
        preset: 'geometry',
        label: 'Lissajous',
      },
      call: {
        preset: 'call',
        name: 'Lab 01',
        text: 'Still in progress.',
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
        motif: 'blueprint',
      },
      writing: {
        preset: 'portal',
        number: '03',
        name: 'Writing',
        note: 'Notes & essays',
        href: '/writing',
        accent: '#f09a5e',
        motif: 'folio',
      },
      channels: {
        preset: 'index',
        label: 'Links',
        links: [
          { label: 'GitHub', href: 'https://github.com/ekesti' },
          { label: 'Source', href: 'https://github.com/ekesti/prophecy' },
          { label: 'Email', href: 'mailto:hello@ekesti.org' },
          'Coming soon',
        ],
      },
    },
  }
}

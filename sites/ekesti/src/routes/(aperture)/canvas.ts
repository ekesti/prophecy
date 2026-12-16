import { PHOTOS } from '#lib/aperture/backdrop/scenes.ts'
import type { CanvasSpec } from '#lib/aperture/index.ts'
import type { Member } from '#lib/presets/index.ts'

export type PhotoId = keyof typeof PHOTOS
export type LinkRow =
  | string
  | { readonly label: string; readonly href: string }

export interface ResolvedPortal {
  readonly number: string
  readonly name: string
  readonly note: string
  readonly href: string
  readonly accent: string
  readonly motif: 'lead' | 'blueprint' | 'folio'
}

export interface ResolvedChannels {
  readonly label: string
  readonly links: readonly LinkRow[]
}

interface PhotoData {
  readonly photo: PhotoId
  readonly caption: string
}

interface MarqueeData {
  readonly line: string
  readonly credit: string
  readonly lines: readonly [string, string, string]
}

interface CallData {
  readonly name: string
  readonly text: string
}

export interface HomeCanvasInput {
  readonly cards: {
    readonly definition: {
      readonly word: string
      readonly said: string
      readonly kind: string
      readonly senses: readonly string[]
    }
    readonly photo: PhotoData
    readonly marquee: MarqueeData
    readonly stars: { readonly org: string }
    readonly geometry: { readonly label: string }
    readonly call: CallData
    readonly members: {
      readonly label: string
      readonly footer?: readonly [string, string]
    }
    readonly projects: ResolvedPortal
    readonly writing: ResolvedPortal
    readonly channels: ResolvedChannels
  }
}

export interface ProjectsCanvasInput {
  readonly cards: {
    readonly featured: {
      readonly code: string
      readonly name: string
      readonly text: string
      readonly version: string
      readonly meta: string
    }
    readonly secondary: {
      readonly code: string
      readonly name: string
      readonly text: string
      readonly version: string
      readonly meta: string
    }
    readonly photo: PhotoData
    readonly marquee: MarqueeData
    readonly install: {
      readonly label: string
      readonly command: string
      readonly copied: string
    }
    readonly call: CallData
    readonly home: ResolvedPortal
    readonly writing: ResolvedPortal
    readonly links: ResolvedChannels
  }
}

export interface WritingCanvasInput {
  readonly cards: {
    readonly essay: {
      readonly kicker: string
      readonly title: string
      readonly standfirst: string
      readonly byline: string
      readonly read: string
    }
    readonly photo: PhotoData
    readonly marquee: MarqueeData
    readonly principle: {
      readonly ordinal: string
      readonly statement: string
      readonly gloss: string
    }
    readonly call: CallData
    readonly home: ResolvedPortal
    readonly projects: ResolvedPortal
    readonly links: ResolvedChannels
  }
}

type CanvasGeometry = Pick<
  CanvasSpec,
  'layout' | 'medium' | 'compact' | 'short'
>

const HOME_GEOMETRY: CanvasGeometry = {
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
}

const PROJECTS_GEOMETRY: CanvasGeometry = {
  layout: {
    above: {
      axis: 'row',
      lines: 1,
      nodes: [
        { id: 'featured', aspect: 1.5 },
        { id: 'photo', aspect: 0.85 },
        { id: 'marquee', aspect: 1.9 },
        { id: 'install', aspect: 1.35 },
      ],
    },
    below: {
      axis: 'row',
      lines: 1,
      nodes: [
        { id: 'home', aspect: 1.2 },
        { id: 'writing', aspect: 1.2 },
        { id: 'links', aspect: 1.25 },
      ],
    },
    left: {
      axis: 'column',
      lines: 1,
      nodes: [{ id: 'secondary', aspect: 0.55 }],
    },
    right: {
      axis: 'column',
      lines: 1,
      nodes: [{ id: 'call', aspect: 0.55 }],
    },
  },
  compact: {
    above: {
      axis: 'column',
      lines: 1,
      nodes: [
        {
          aspect: 2,
          stack: [
            { id: 'featured', aspect: 1.5 },
            { id: 'photo', aspect: 1 },
          ],
        },
        { id: 'marquee', aspect: 4.1 },
      ],
    },
    below: {
      axis: 'column',
      lines: 1,
      nodes: [
        {
          aspect: 2.85,
          stack: [
            { id: 'home', aspect: 1.4 },
            { id: 'writing', aspect: 1.4 },
          ],
        },
        { id: 'install', aspect: 4.1 },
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
        { id: 'featured', aspect: 1.5 },
        { id: 'marquee', aspect: 2 },
      ],
    },
    below: {
      axis: 'row',
      lines: 1,
      nodes: [
        { id: 'home', aspect: 1 },
        { id: 'writing', aspect: 1 },
        { id: 'install', aspect: 1.5 },
      ],
    },
    left: { axis: 'column', lines: 1, nodes: [] },
    right: { axis: 'column', lines: 1, nodes: [] },
  },
}

const WRITING_GEOMETRY: CanvasGeometry = {
  layout: {
    above: {
      axis: 'row',
      lines: 1,
      nodes: [
        { id: 'essay', aspect: 1.7 },
        { id: 'photo', aspect: 0.85 },
        { id: 'marquee', aspect: 1.85 },
      ],
    },
    below: {
      axis: 'row',
      lines: 1,
      nodes: [
        { id: 'home', aspect: 1.2 },
        { id: 'projects', aspect: 1.2 },
        { id: 'links', aspect: 1.25 },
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
  compact: {
    above: {
      axis: 'column',
      lines: 1,
      nodes: [
        {
          aspect: 2,
          stack: [
            { id: 'essay', aspect: 1.5 },
            { id: 'photo', aspect: 1 },
          ],
        },
        { id: 'marquee', aspect: 4.1 },
      ],
    },
    below: {
      axis: 'column',
      lines: 1,
      nodes: [
        {
          aspect: 2.85,
          stack: [
            { id: 'home', aspect: 1.4 },
            { id: 'projects', aspect: 1.4 },
          ],
        },
        { id: 'links', aspect: 4.6 },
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
        { id: 'essay', aspect: 1.6 },
        { id: 'marquee', aspect: 2 },
      ],
    },
    below: {
      axis: 'row',
      lines: 1,
      nodes: [
        { id: 'home', aspect: 1 },
        { id: 'projects', aspect: 1 },
        { id: 'links', aspect: 1.5 },
      ],
    },
    left: { axis: 'column', lines: 1, nodes: [] },
    right: { axis: 'column', lines: 1, nodes: [] },
  },
}

/**
 * Home (`/`) stepped-back canvas: pairs responsive geometry with localized
 * data from `content/_data/home.toml` + `content/<locale>/_data/home.toml`
 * and live GitHub ISR stats.
 */
export function home_canvas(
  home: HomeCanvasInput,
  stars: number | null,
  members: readonly Member[],
): CanvasSpec {
  const { cards } = home
  return {
    ...HOME_GEOMETRY,
    pieces: {
      definition: { preset: 'definition', ...cards.definition },
      photo: {
        preset: 'photo',
        photo: PHOTOS[cards.photo.photo],
        caption: cards.photo.caption,
      },
      marquee: { preset: 'marquee', ...cards.marquee },
      stars: { preset: 'stars', count: stars, org: cards.stars.org },
      geometry: { preset: 'geometry', ...cards.geometry },
      call: { preset: 'call', ...cards.call },
      members: { preset: 'members', ...cards.members, members },
      projects: { preset: 'portal', ...cards.projects },
      writing: { preset: 'portal', ...cards.writing },
      channels: { preset: 'index', ...cards.channels },
    },
  }
}

export function projects_canvas(projects: ProjectsCanvasInput): CanvasSpec {
  const { cards } = projects
  return {
    ...PROJECTS_GEOMETRY,
    pieces: {
      featured: { preset: 'repo', ...cards.featured },
      secondary: { preset: 'repo', ...cards.secondary },
      photo: {
        preset: 'photo',
        photo: PHOTOS[cards.photo.photo],
        caption: cards.photo.caption,
      },
      marquee: { preset: 'marquee', ...cards.marquee },
      install: { preset: 'command', ...cards.install },
      call: { preset: 'call', ...cards.call },
      home: { preset: 'portal', ...cards.home },
      writing: { preset: 'portal', ...cards.writing },
      links: { preset: 'index', ...cards.links },
    },
  }
}

export function writing_canvas(writing: WritingCanvasInput): CanvasSpec {
  const { cards } = writing
  return {
    ...WRITING_GEOMETRY,
    pieces: {
      essay: { preset: 'essay', ...cards.essay },
      photo: {
        preset: 'photo',
        photo: PHOTOS[cards.photo.photo],
        caption: cards.photo.caption,
      },
      marquee: { preset: 'marquee', ...cards.marquee },
      principle: { preset: 'principle', ...cards.principle },
      call: { preset: 'call', ...cards.call },
      home: { preset: 'portal', ...cards.home },
      projects: { preset: 'portal', ...cards.projects },
      links: { preset: 'index', ...cards.links },
    },
  }
}

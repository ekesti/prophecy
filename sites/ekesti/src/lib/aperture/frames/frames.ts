import { delocalize } from '@ekesti/prophecy/runtime'
import type { Component } from 'svelte'

export type Scene = 'none' | 'forest' | 'dusk'

export interface Accent {
  /**
   * Accent on paper, solid keys and focus rings (`--vermilion`).
   */
  readonly on_paper: string
  /**
   * Accent on dark ink: E-arm labels, margin cues and minimap frame
   * (`--vermilion-on-ink`).
   */
  readonly on_ink: string
}

/**
 * What fills the K's stem, a different instrument for each scene: one count
 * set as large as the stem allows; a board of entries, each with its state;
 * or a count over a ruled, blank form.
 */
export type Panel =
  | {
      readonly kind: 'count'
      readonly value: string
      readonly label: string
      readonly note: string
    }
  | {
      readonly kind: 'board'
      readonly entries: readonly (readonly [string, string])[]
    }
  | {
      readonly kind: 'form'
      readonly value: string
      readonly label: string
      readonly note: string
    }

/**
 * An entry at the foot of a frame's page: a name and a word on it, and
 * where it leads, if anywhere yet.
 */
export interface Item {
  readonly name: string
  readonly detail?: string
  readonly href?: string
}

/**
 * Serializable frame data resolved from `content/_data/frames.toml` +
 * `content/<locale>/_data/frames.toml` on the server.
 */
export interface FrameData {
  readonly section: string
  readonly number: string
  readonly name: string
  readonly path: string
  readonly note: string
  readonly scene: Scene
  readonly accent: Accent
  readonly glyphs: string
  readonly kicker: string
  readonly panel: Panel
  readonly title: string
  readonly lead: string
  readonly items: readonly Item[]
  readonly facts: readonly (readonly [string, string])[]
}

/**
 * A top-level section of the showcase: one frame on the film, with its
 * optional miniature cel component attached on the client/SSR side.
 */
export interface Frame extends FrameData {
  /**
   * Miniature cel component drawn on the 35 mm film strip when this frame
   * is not active in the gate. Omit to use the default `plate/page.svelte`,
   * or set `null` for a blank ink cel.
   */
  readonly still?: Component<{ frame: Frame; hidden?: boolean }> | null
}

/**
 * What the index's margins show of a frame either side of the gate.
 */
export type Neighbour = Pick<
  FrameData,
  'number' | 'name' | 'note' | 'items' | 'facts'
>

/**
 * The film's head and tail leaders, shown past the first and last frames.
 */
export interface Leaders {
  readonly head: Neighbour
  readonly tail: Neighbour
}

/**
 * Extracts the first unlocalized URL path segment for aperture section
 * lookup.
 */
export function section_of(
  url: Pick<URL, 'href'> | undefined | null,
): string | undefined {
  if (!url) {
    return undefined
  }
  const [section = ''] = delocalize(new URL(url.href))
    .split('/')
    .filter(Boolean)
  return section
}

/**
 * Finds the frame of a section inside a resolved frame list.
 */
export function frame_in<T extends Pick<FrameData, 'section'>>(
  frames: readonly T[],
  section: string,
): T {
  const found = frames.find((item) => item.section === section)
  if (!found) {
    throw new Error(`No frame for the section "${section}".`)
  }
  return found
}

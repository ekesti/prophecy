import type { onNavigate } from '$app/navigation'

import { type Frame, section_of } from './frames'

type _Navigation = Parameters<Parameters<typeof onNavigate>[0]>[0]

/**
 * The frame a URL belongs to, by its first path segment: the root is the
 * index's, and a section's own pages are its frame's. Any other path, as a
 * content page's, has none.
 */
export function frame_of(
  frames: readonly Frame[],
  url: Pick<URL, 'href'> | undefined | null,
): Frame | undefined {
  const section = section_of(url)
  return section === undefined
    ? undefined
    : frames.find((frame) => frame.section === section)
}

/**
 * What the projector needs from the aperture.
 */
export interface Gate {
  advance(
    direction: 1 | -1,
    updated: Promise<unknown>,
    target: Frame,
  ): Promise<void> | void
}

/**
 * Between top-level sections, the film advances one frame through the hole:
 * forward when moving down the list, back when moving up. Within a section,
 * navigation is left alone.
 */
export function project(
  frames: readonly Frame[],
  navigation: _Navigation,
  gate: Gate | undefined,
): Promise<void> | void {
  const travel = crossing(frames, navigation)
  if (!travel || !gate) {
    return
  }
  const [from, to] = travel
  const from_index = frames.findIndex(
    (item) => item.section === from.section,
  )
  const to_index = frames.findIndex((item) => item.section === to.section)
  const direction = to_index > from_index ? 1 : -1
  return gate.advance(direction, navigation.complete, to)
}

/**
 * The two frames a navigation crosses between, if it leaves one for
 * another.
 */
function crossing(
  frames: readonly Frame[],
  navigation: _Navigation,
): [Frame, Frame] | undefined {
  const [from, to] = [navigation.from, navigation.to].map((end) =>
    frame_of(frames, end?.url),
  )
  return from && to && from.section !== to.section ? [from, to] : undefined
}

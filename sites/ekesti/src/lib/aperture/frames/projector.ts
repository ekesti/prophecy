import type { onNavigate } from '$app/navigation'

import { deLocalizeUrl } from '#lib/paraglide/runtime.js'

import { FRAMES, type Frame } from './frames.ts'

type Navigation = Parameters<Parameters<typeof onNavigate>[0]>[0]

/**
 * The frame a URL belongs to, by its first path segment: the root is the
 * index's, and a section's own pages are its frame's. Any other path, as a
 * content page's, has none.
 */
export function frame_of(
  url: Pick<URL, 'href'> | undefined | null,
): Frame | undefined {
  if (!url) {
    return undefined
  }
  const [section = ''] = deLocalizeUrl(new URL(url.href))
    .pathname.split('/')
    .filter(Boolean)
  return FRAMES.find((frame) => frame.section === section)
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
  navigation: Navigation,
  gate: Gate | undefined,
): Promise<void> | void {
  const travel = crossing(navigation)
  if (!travel || !gate) {
    return
  }
  const [from, to] = travel
  const direction = FRAMES.indexOf(to) > FRAMES.indexOf(from) ? 1 : -1
  return gate.advance(direction, navigation.complete, to)
}

/**
 * The two frames a navigation crosses between, if it leaves one for
 * another.
 */
function crossing(navigation: Navigation): [Frame, Frame] | undefined {
  const [from, to] = [navigation.from, navigation.to].map((end) =>
    frame_of(end?.url),
  )
  return from && to && from !== to ? [from, to] : undefined
}

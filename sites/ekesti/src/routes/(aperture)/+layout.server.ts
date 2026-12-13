import { data } from '@ekesti/prophecy'
import type { Config } from '@sveltejs/adapter-vercel'
import { z } from 'zod'

import type { FrameData, Leaders } from '#lib/aperture/frames/frames.ts'

import type { LayoutServerLoad } from './$types'
import { _home_data } from './+page.server.ts'
import { pair } from './cards.server.ts'

const item_schema = z.object({
  name: z.string(),
  detail: z.string().optional(),
  href: z.string().optional(),
})

const neighbour_schema = z.object({
  number: z.string(),
  name: z.string(),
  note: z.string(),
  items: z.array(item_schema),
  facts: z.array(pair),
})

const panel_schema = z.discriminatedUnion('kind', [
  z.object({
    kind: z.literal('count'),
    value: z.string(),
    label: z.string(),
    note: z.string(),
  }),
  z.object({
    kind: z.literal('board'),
    entries: z.array(pair),
  }),
  z.object({
    kind: z.literal('form'),
    value: z.string(),
    label: z.string(),
    note: z.string(),
  }),
])

const raw_frame_schema = z.object({
  section: z.string(),
  number: z.string(),
  name: z.string(),
  note: z.string(),
  scene: z.enum(['none', 'forest', 'dusk']),
  glyphs: z.string().default('open systems'),
  accent: z.object({
    on_paper: z.string(),
    on_ink: z.string(),
  }),
  kicker: z.string(),
  panel: panel_schema,
  title: z.string(),
  lead: z.string(),
  items: z.array(item_schema),
  facts: z.array(pair),
})

const frames_schema = z.object({
  order: z.array(z.string()).min(1),
  frames: z.record(z.string(), raw_frame_schema),
  leaders: z.object({
    head: neighbour_schema,
    tail: neighbour_schema,
  }),
})

export const _frames_data = data(
  'frames',
  frames_schema,
  (raw, ctx): { frames: FrameData[]; leaders: Leaders } => {
    const frames = raw.order.map((id): FrameData => {
      const entry = raw.frames[id]
      if (!entry) {
        throw new Error(
          `Unknown frame id "${id}" in content/_data/frames.toml`,
        )
      }
      return {
        ...entry,
        path: ctx.path(entry.section),
        items: entry.items.map((item) => ({
          ...item,
          href: item.href ? ctx.href(item.href) : undefined,
        })),
      }
    })
    return { frames, leaders: raw.leaders }
  },
)

/**
 * Vercel ISR: edge-cache rendered aperture pages and refresh dynamic stats
 * in the background at most once per hour.
 */
export const config: Config = {
  isr: {
    expiration: 3600,
  },
}

export const load: LayoutServerLoad = () => {
  const { frames, leaders } = _frames_data.load()
  const { observations } = _home_data.load()

  return { frames, leaders, observations }
}

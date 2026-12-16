import type { DataContext } from '@ekesti/prophecy'
import { z } from 'zod'

import type { LinkRow, ResolvedChannels, ResolvedPortal } from './canvas.ts'

export const pair = z.tuple([z.string(), z.string()])
export const photo_id = z.enum(['forest', 'dusk'])
export const motif_id = z.enum(['lead', 'blueprint', 'folio'])

export const photo_schema = z.object({
  photo: photo_id,
  caption: z.string(),
})

export const marquee_schema = z.object({
  line: z.string(),
  credit: z.string(),
  lines: z.tuple([z.string(), z.string(), z.string()]),
})

export const call_schema = z.object({
  name: z.string(),
  text: z.string(),
})

export const portal_schema = z.object({
  number: z.string(),
  section: z.string(),
  name: z.string(),
  note: z.string(),
  accent: z.string(),
  motif: motif_id,
})

export const channels_schema = z.object({
  label: z.string(),
  order: z.array(z.string()),
  items: z.record(
    z.string(),
    z.object({
      label: z.string(),
      href: z.string().optional(),
    }),
  ),
})

export function resolve_portal(
  ctx: DataContext,
  portal: z.output<typeof portal_schema>,
): ResolvedPortal {
  return {
    number: portal.number,
    name: portal.name,
    note: portal.note,
    href: ctx.path(portal.section),
    accent: portal.accent,
    motif: portal.motif,
  }
}

export function resolve_channels(
  ctx: DataContext,
  channels: z.output<typeof channels_schema>,
): ResolvedChannels {
  const links = channels.order.flatMap((id): LinkRow[] => {
    const item = channels.items[id]
    if (!item) {
      return []
    }
    const href = item.href ? ctx.href(item.href) : undefined
    return [href ? { label: item.label, href } : item.label]
  })
  return { label: channels.label, links }
}

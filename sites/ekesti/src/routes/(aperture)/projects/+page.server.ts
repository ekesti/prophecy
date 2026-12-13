import { data } from '@ekesti/prophecy'
import { z } from 'zod'

import {
  call_schema,
  channels_schema,
  marquee_schema,
  photo_schema,
  portal_schema,
  resolve_channels,
  resolve_portal,
} from '../cards.server.ts'
import type { PageServerLoad } from './$types'

const repo_card_schema = z.object({
  code: z.string(),
  name: z.string(),
  text: z.string(),
  version: z.string(),
  meta: z.string(),
})

const projects_schema = z.object({
  cards: z.object({
    featured: repo_card_schema,
    secondary: repo_card_schema,
    photo: photo_schema,
    marquee: marquee_schema,
    install: z.object({
      label: z.string(),
      command: z.string(),
      copied: z.string(),
    }),
    call: call_schema,
    home: portal_schema,
    writing: portal_schema,
    links: channels_schema,
  }),
})

export const _projects_data = data(
  'projects',
  projects_schema,
  (raw, ctx) => ({
    cards: {
      featured: raw.cards.featured,
      secondary: raw.cards.secondary,
      photo: raw.cards.photo,
      marquee: raw.cards.marquee,
      install: raw.cards.install,
      call: raw.cards.call,
      home: resolve_portal(ctx, raw.cards.home),
      writing: resolve_portal(ctx, raw.cards.writing),
      links: resolve_channels(ctx, raw.cards.links),
    },
  }),
)

export const load: PageServerLoad = () => ({
  projects: _projects_data.load(),
})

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

const writing_schema = z.object({
  cards: z.object({
    essay: z.object({
      kicker: z.string(),
      title: z.string(),
      standfirst: z.string(),
      byline: z.string(),
      read: z.string(),
    }),
    photo: photo_schema,
    marquee: marquee_schema,
    principle: z.object({
      ordinal: z.string(),
      statement: z.string(),
      gloss: z.string(),
    }),
    call: call_schema,
    home: portal_schema,
    projects: portal_schema,
    links: channels_schema,
  }),
})

export const _writing_data = data(
  'writing',
  writing_schema,
  (raw, ctx) => ({
    cards: {
      essay: raw.cards.essay,
      photo: raw.cards.photo,
      marquee: raw.cards.marquee,
      principle: raw.cards.principle,
      call: raw.cards.call,
      home: resolve_portal(ctx, raw.cards.home),
      projects: resolve_portal(ctx, raw.cards.projects),
      links: resolve_channels(ctx, raw.cards.links),
    },
  }),
)

export const load: PageServerLoad = () => ({
  writing: _writing_data.load(),
})

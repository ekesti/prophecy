import { data } from '@ekesti/prophecy'
import { z } from 'zod'

import { fetch_members, fetch_org_stars } from '#lib/server/github.ts'

import type { PageServerLoad } from './$types'
import {
  call_schema,
  channels_schema,
  marquee_schema,
  pair,
  photo_schema,
  portal_schema,
  resolve_channels,
  resolve_portal,
} from './cards.server.ts'

const observation_schema = z.object({
  site: z.union([z.literal(0), z.literal(1), z.literal(2)]),
  message: z.string(),
  status: z.string(),
})

const home_schema = z.object({
  github_org: z.string(),
  team_handles: z.array(z.string()),
  slogans: z
    .array(z.tuple([z.string(), z.string(), z.string(), z.string()]))
    .min(1),
  discovery: z.object({
    brand: z.string(),
    suffix: z.string(),
    identity: pair,
    philosophy: z.string(),
  }),
  observations: z.array(observation_schema).min(3),
  cards: z.object({
    definition: z.object({
      word: z.string(),
      said: z.string(),
      kind: z.string(),
      senses: z.array(z.string()).min(1),
    }),
    photo: photo_schema,
    marquee: marquee_schema,
    stars: z.object({ org: z.string() }),
    geometry: z.object({ label: z.string() }),
    call: call_schema,
    members: z.object({ label: z.string(), footer: pair.optional() }),
    projects: portal_schema,
    writing: portal_schema,
    channels: channels_schema,
  }),
})

export const _home_data = data('home', home_schema, (raw, ctx) => ({
  github_org: raw.github_org,
  team_handles: raw.team_handles,
  slogans: raw.slogans,
  discovery: raw.discovery,
  observations: raw.observations,
  cards: {
    definition: raw.cards.definition,
    photo: raw.cards.photo,
    marquee: raw.cards.marquee,
    stars: raw.cards.stars,
    geometry: raw.cards.geometry,
    call: raw.cards.call,
    members: raw.cards.members,
    projects: resolve_portal(ctx, raw.cards.projects),
    writing: resolve_portal(ctx, raw.cards.writing),
    channels: resolve_channels(ctx, raw.cards.channels),
  },
}))

export const load: PageServerLoad = async ({ fetch }) => {
  const home = _home_data.load()
  const [stars, members] = await Promise.all([
    fetch_org_stars(fetch, home.github_org),
    fetch_members(fetch, home.team_handles),
  ])

  return { home, stars, members }
}

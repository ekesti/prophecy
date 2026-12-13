import type { Config } from '@sveltejs/adapter-vercel'

import { fetch_members, fetch_org_stars } from '#lib/server/github.ts'

import type { LayoutServerLoad } from './$types'

const TEAM_HANDLES = ['caelyreth', 'so1ve'] as const

/**
 * Vercel ISR: edge-cache rendered aperture pages and refresh GitHub org
 * stats and team avatars in the background at most once per hour.
 */
export const config: Config = {
  isr: {
    expiration: 3600,
  },
}

export const load: LayoutServerLoad = async ({ fetch }) => {
  const [stars, members] = await Promise.all([
    fetch_org_stars(fetch),
    fetch_members(fetch, TEAM_HANDLES),
  ])
  return { stars, members }
}

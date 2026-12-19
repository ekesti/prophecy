import { site } from 'virtual:prophecy/server'

import type { RequestHandler } from './$types'

export const prerender = false

const CACHE = 'public, max-age=3600, s-maxage=86400'

export const GET: RequestHandler = ({ url }) => {
  const origin = (site.spec.site.origin ?? url.origin).replace(/\/+$/, '')
  const body = `User-agent: *\nAllow: /\n\nSitemap: ${origin}/sitemap.xml\n`

  return new Response(body, {
    headers: {
      'Content-Type': 'text/plain; charset=utf-8',
      'Cache-Control': CACHE,
    },
  })
}

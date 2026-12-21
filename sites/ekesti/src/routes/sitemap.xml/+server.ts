import { site } from 'virtual:prophecy/server'

import type { RequestHandler } from './$types'

export const prerender = false

const CACHE = 'public, max-age=3600, s-maxage=86400'
const ROUTES = ['/', '/projects', '/writing', '/postcard'] as const

function escape_xml(value: string): string {
  return value
    .replaceAll('&', '&amp;')
    .replaceAll('<', '&lt;')
    .replaceAll('>', '&gt;')
    .replaceAll('"', '&quot;')
    .replaceAll("'", '&apos;')
}

export const GET: RequestHandler = ({ url }) => {
  const origin = (site.spec.site.origin ?? url.origin).replace(/\/+$/, '')
  const entries = ROUTES.map(
    (route) =>
      `  <url>\n    <loc>${escape_xml(`${origin}${route}`)}</loc>\n  </url>`,
  ).join('\n')
  const xml = `<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">\n${entries}\n</urlset>\n`

  return new Response(xml, {
    headers: {
      'Content-Type': 'application/xml; charset=utf-8',
      'Cache-Control': CACHE,
    },
  })
}

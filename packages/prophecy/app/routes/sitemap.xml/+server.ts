import { renderSitemapXml } from '@ekesti/prophecy/internal'
import { error } from '@sveltejs/kit'
import { site } from 'virtual:prophecy/server'

export const prerender = true

export function GET() {
  const xml = renderSitemapXml(site)

  if (!xml) error(404, 'Not found')

  return new Response(xml, {
    headers: { 'Content-Type': 'application/xml; charset=utf-8' },
  })
}

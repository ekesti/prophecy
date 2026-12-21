import { renderRssFeed } from '@ekesti/prophecy/internal'
import { error } from '@sveltejs/kit'
import { site } from 'virtual:prophecy/server'

export const prerender = true

export function GET() {
  const xml = renderRssFeed(site)

  if (!xml) error(404, 'Not found')

  return new Response(xml, {
    headers: { 'Content-Type': 'application/rss+xml; charset=utf-8' },
  })
}

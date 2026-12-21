import { renderRobotsTxt } from '@ekesti/prophecy/internal'
import { error } from '@sveltejs/kit'
import { site } from 'virtual:prophecy/server'

export const prerender = true

export function GET() {
  const body = renderRobotsTxt(site)

  if (!body) error(404, 'Not found')

  return new Response(body, {
    headers: { 'Content-Type': 'text/plain; charset=utf-8' },
  })
}

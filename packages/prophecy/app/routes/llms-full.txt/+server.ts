import { readFile } from 'node:fs/promises'

import { renderLlmsFullTxt } from '@ekesti/prophecy/internal'
import { error } from '@sveltejs/kit'
import { site } from 'virtual:prophecy/server'

export const prerender = true

export async function GET() {
  const body = await renderLlmsFullTxt(site, (entry) =>
    readFile(entry.absolute, 'utf8'),
  )

  if (!body) error(404, 'Not found')

  return new Response(body, {
    headers: { 'Content-Type': 'text/plain; charset=utf-8' },
  })
}

import { readFile } from 'node:fs/promises'

import { getLocale, renderEntryMarkdown } from '@ekesti/prophecy'
import type { Entry } from '@ekesti/prophecy'
import { error } from '@sveltejs/kit'
import { site } from 'virtual:prophecy/server'

export const prerender = true

function isPublic(entry: Entry | undefined): entry is Entry {
  return Boolean(
    entry && !entry.frontmatter.draft && !entry.frontmatter.noindex,
  )
}

function findPublicEntry(path: string): Entry | undefined {
  const slug = path === 'index' ? '' : path
  const entry = site.entries.get(getLocale())?.get(slug)

  return isPublic(entry) ? entry : undefined
}

export async function GET({
  params,
}: {
  readonly params: { readonly path: string }
}) {
  if (!site.spec.seo.markdown) error(404, 'Not found')
  const entry = findPublicEntry(params.path)

  if (!entry) error(404, 'Not found')

  const raw = await readFile(entry.absolute, 'utf8')

  return new Response(renderEntryMarkdown(site, entry, raw), {
    headers: { 'Content-Type': 'text/markdown; charset=utf-8' },
  })
}

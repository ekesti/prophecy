import { readFile } from 'node:fs/promises'

import {
  getLocale,
  markdownEntryKey,
  renderEntryMarkdown,
} from '@ekesti/prophecy'
import type { Entry } from '@ekesti/prophecy'
import { error } from '@sveltejs/kit'
import { markdownPages, site } from 'virtual:prophecy/server'

export const prerender = true

function isPublic(entry: Entry | undefined): entry is Entry {
  return Boolean(
    entry && !entry.frontmatter.draft && !entry.frontmatter.noindex,
  )
}

function findPublicEntry(path: string, locale: string): Entry | undefined {
  const slug = path === 'index' ? '' : path
  const entry = site.entries.get(locale)?.get(slug)

  return isPublic(entry) ? entry : undefined
}

async function resolveMarkdownBody(
  locale: string,
  entry: Entry,
): Promise<string> {
  const cached = markdownPages.get(markdownEntryKey(locale, entry.slug))

  if (cached !== undefined) return cached
  const raw = await readFile(entry.absolute, 'utf8')

  return renderEntryMarkdown(site, entry, raw)
}

export async function GET({
  params,
}: {
  readonly params: { readonly path: string }
}) {
  if (!site.spec.seo.markdown) error(404, 'Not found')
  const locale = getLocale()
  const entry = findPublicEntry(params.path, locale)

  if (!entry) error(404, 'Not found')

  const body = await resolveMarkdownBody(locale, entry)

  return new Response(body, {
    headers: { 'Content-Type': 'text/markdown; charset=utf-8' },
  })
}

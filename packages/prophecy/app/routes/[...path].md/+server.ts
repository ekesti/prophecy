import { readFile } from 'node:fs/promises'

import { locale as getLocale } from '@ekesti/prophecy'
import type { Entry } from '@ekesti/prophecy'
import {
  markdownEntryKey,
  renderEntryMarkdown,
} from '@ekesti/prophecy/internal'
import { error } from '@sveltejs/kit'
import { markdownPages, site } from 'virtual:prophecy/server'

export const prerender = true

function is_public(entry: Entry | undefined): entry is Entry {
  return Boolean(
    entry && !entry.frontmatter.draft && !entry.frontmatter.noindex,
  )
}

function find_public_entry(
  path: string,
  locale: string,
): Entry | undefined {
  const slug = path === 'index' ? '' : path
  const entry = site.entries.get(locale)?.get(slug)

  return is_public(entry) ? entry : undefined
}

async function resolve_markdown_body(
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
  const entry = find_public_entry(params.path, locale)

  if (!entry) error(404, 'Not found')

  const body = await resolve_markdown_body(locale, entry)

  return new Response(body, {
    headers: { 'Content-Type': 'text/markdown; charset=utf-8' },
  })
}

import { readFile } from 'node:fs/promises'

import { findEntry, getLocale, pathOf } from '@ekesti/prophecy'
import { error } from '@sveltejs/kit'
import { parseMarkdown } from 'comark'
import toml from 'comark-toml'
import { site } from 'virtual:prophecy/server'

import type { PageServerLoad } from './$types'

export const prerender = true

export const load: PageServerLoad = async ({ params }) => {
  const locale = getLocale()
  const slug = params.path
  const found = findEntry(site, locale, slug)

  if (!found) error(404, 'Not found')

  const { entry, fallback } = found
  const { locales } = site.spec.i18n
  const document = await parseMarkdown(
    await readFile(entry.absolute, 'utf8'),
    { autoClose: false, plugins: [toml()] },
  )

  return {
    document,
    fallback,
    title: entry.frontmatter.title,
    languages: locales.map((tag) => ({
      locale: tag,
      href: pathOf(site.spec, tag, slug),
    })),
    // Only real translations are alternates; a fallback page points
    // search engines at the page it shows instead.
    alternates: locales
      .filter((tag) => site.entries.get(tag)?.has(slug))
      .map((tag) => ({ locale: tag, href: pathOf(site.spec, tag, slug) })),
    canonical: fallback ? pathOf(site.spec, entry.locale, slug) : undefined,
  }
}

import { readFile } from 'node:fs/promises'

import { find_entry, localize, path_of } from '@ekesti/prophecy'
import { error } from '@sveltejs/kit'
import { parseMarkdown } from 'comark'
import toml from 'comark-toml'

import { getLocale } from '#lib/paraglide/runtime.js'
import { get_site } from '#lib/site.server.ts'

import type { PageServerLoad } from './$types'

export const prerender = true

export const load: PageServerLoad = async ({ params }) => {
  const site = await get_site()
  const locale = getLocale()
  const slug = params.path
  const found = find_entry(site, locale, slug)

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
    site_title: localize(site.spec, site.spec.site.title, locale),
    languages: locales.map((tag) => ({
      locale: tag,
      href: path_of(site.spec, tag, slug),
    })),
    // Only real translations are alternates; a fallback page points
    // search engines at the page it shows instead.
    alternates: locales
      .filter((tag) => site.entries.get(tag)?.has(slug))
      .map((tag) => ({ locale: tag, href: path_of(site.spec, tag, slug) })),
    canonical: fallback
      ? path_of(site.spec, entry.locale, slug)
      : undefined,
  }
}

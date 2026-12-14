import { find_folder_redirect, is_docs_site } from '#src/docs/nav.ts'
import { path_of } from '#src/i18n.ts'
import type { Path } from '#src/i18n.ts'
import type { Site } from '#src/resolve.ts'

function docs_root_path(
  site: Site,
  locale: string,
  has_root: boolean,
): Path[] {
  if (has_root || !is_docs_site(site)) return []
  return find_folder_redirect(site, locale, '')
    ? [path_of(site.spec, locale, '')]
    : []
}

/**
 * Every page URL of a site: each entry of the default locale in every
 * locale, since untranslated pages are served through fallback. Docs sites
 * without a root index also include localized root paths that redirect to
 * the first docs page.
 */
export function site_paths(site: Site): Path[] {
  const { locales, default: base } = site.spec.i18n
  const slugs = [...(site.entries.get(base)?.keys() ?? [])].toSorted()
  const has_root = slugs.includes('')

  return locales.flatMap((locale) => [
    ...docs_root_path(site, locale, has_root),
    ...slugs.map((slug) => path_of(site.spec, locale, slug)),
  ])
}

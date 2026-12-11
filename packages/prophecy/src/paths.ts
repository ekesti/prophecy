import { path_of } from '#src/i18n.ts'
import type { Path } from '#src/i18n.ts'
import type { Site } from '#src/resolve.ts'

/**
 * Every page URL of a site: each entry of the default locale in every
 * locale, since untranslated pages are served through fallback.
 */
export function site_paths(site: Site): Path[] {
  const { locales, default: base } = site.spec.i18n
  const slugs = [...(site.entries.get(base)?.keys() ?? [])].toSorted()

  return locales.flatMap((locale) =>
    slugs.map((slug) => path_of(site.spec, locale, slug)),
  )
}

import { find_folder_redirect, is_docs_site } from '#src/docs/nav.ts'
import { path_of } from '#src/i18n.ts'
import type { Path } from '#src/i18n.ts'
import type { Site } from '#src/resolve.ts'
import { entry_markdown_path } from '#src/seo.ts'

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

function markdown_twin_paths(site: Site): Path[] {
  if (!site.spec.seo.markdown) return []

  return site.spec.i18n.locales.flatMap((locale) =>
    [...(site.entries.get(locale)?.values() ?? [])]
      .filter(
        (entry) => !entry.frontmatter.draft && !entry.frontmatter.noindex,
      )
      .toSorted((a, b) => a.slug.localeCompare(b.slug))
      .map((entry) => entry_markdown_path(site.spec, locale, entry.slug)),
  )
}

function static_discovery_paths(site: Site): Path[] {
  const { seo, site: info } = site.spec
  const has_origin = Boolean(info.origin)
  const items: [boolean, readonly Path[]][] = [
    [has_origin && seo.sitemap, ['/sitemap.xml']],
    [seo.robots, ['/robots.txt']],
    [seo.llms, ['/llms.txt', '/llms-full.txt']],
    [has_origin && seo.rss, ['/feed.xml']],
  ]

  return items.flatMap(([enabled, paths]) => (enabled ? [...paths] : []))
}

/**
 * Prerender URLs for all enabled SEO and AI-agent discovery endpoints
 * (`sitemap.xml`, `robots.txt`, `llms.txt`, `llms-full.txt`, `feed.xml`,
 * and real entry `.md` twins).
 */
export function discovery_paths(site: Site): Path[] {
  return [...static_discovery_paths(site), ...markdown_twin_paths(site)]
}

import type {
  DocsBannerConfig,
  DocsFooterConfig,
  DocsSocialLink,
} from '#src/docs/shell/helpers.ts'
import { localize, path_of } from '#src/i18n.ts'
import type { Site } from '#src/resolve.ts'

import {
  build_docs_tree,
  collection_title,
  first_clickable_href,
  humanize_slug,
} from './nav.ts'
import type { NavSection } from './nav.ts'

type NavItem = Site['spec']['nav'][number]

const is_external = (to: string): boolean => /^https?:\/\//i.test(to)

const href_of = (site: Site, locale: string, to: string): string =>
  is_external(to) ? to : path_of(site.spec, locale, to)

function nav_label(site: Site, locale: string, item: NavItem): string {
  if (item.label !== undefined) {
    return localize(site.spec, item.label, locale)
  }
  const id = item.to.replace(/^\/+|\/+$/g, '')
  const collection = site.collections.find((entry) => entry.id === id)

  if (collection) {
    return collection_title(site, collection, locale)
  }
  return id
    ? humanize_slug(id)
    : localize(site.spec, site.spec.site.title, locale)
}

function collection_sections(site: Site, locale: string): NavSection[] {
  return site.collections
    .filter(({ spec }) => spec.preset === 'docs')
    .map((collection) => ({
      label: collection_title(site, collection, locale),
      href:
        first_clickable_href(
          build_docs_tree(site, locale, collection.id),
        ) ?? path_of(site.spec, locale, collection.id),
    }))
}

/**
 * The site's top-level sections for the header: `[[nav]]` when written,
 * otherwise one link per docs collection.
 */
export function build_site_nav(site: Site, locale: string): NavSection[] {
  if (site.spec.nav.length === 0) {
    return collection_sections(site, locale)
  }
  return site.spec.nav.map((item) => ({
    label: nav_label(site, locale, item),
    href: href_of(site, locale, item.to),
  }))
}

/**
 * The site's `[footer]`, localized, with links resolved for `locale`.
 */
export function build_site_footer(
  site: Site,
  locale: string,
): DocsFooterConfig | undefined {
  const { footer } = site.spec

  if (!footer) {
    return undefined
  }
  return {
    ...(footer.note === undefined
      ? {}
      : { note: localize(site.spec, footer.note, locale) }),
    groups: footer.groups.map((group) => ({
      title: localize(site.spec, group.title, locale),
      links: group.links.map((link) => ({
        label: localize(site.spec, link.label, locale),
        href: href_of(site, locale, link.to),
      })),
    })),
  }
}

/**
 * The site's `[banner]`, localized, with optional `to` resolved for
 * `locale`.
 */
export function build_site_banner(
  site: Site,
  locale: string,
): DocsBannerConfig | undefined {
  const { banner } = site.spec

  if (!banner) return undefined
  return {
    id: banner.id,
    text: localize(site.spec, banner.text, locale),
    ...(banner.to ? { href: href_of(site, locale, banner.to) } : {}),
    tone: banner.tone,
    dismissible: banner.dismissible,
  }
}

function social_fallback_label(
  icon: string | undefined,
  href: string,
): string {
  if (icon) return humanize_slug(icon)
  try {
    return new URL(href).hostname.replace(/^www\./, '')
  } catch {
    return href
  }
}

/**
 * The site's `[[site.social]]` links, localized for `locale`.
 */
export function build_site_social(
  site: Site,
  locale: string,
): DocsSocialLink[] {
  return site.spec.site.social.map((item) => ({
    label: item.label
      ? localize(site.spec, item.label, locale)
      : social_fallback_label(item.icon, item.href),
    href: item.href,
    ...(item.icon ? { icon: item.icon } : {}),
  }))
}

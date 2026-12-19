import {
  getLocale,
  humanizeSlug,
  isDocsSite,
  localize,
  pathOf,
  resolveIcons,
} from '@ekesti/prophecy'
import type { Site } from '@ekesti/prophecy'
import { site } from 'virtual:prophecy/server'

function isExternal(url: string): boolean {
  return /^https?:\/\//i.test(url)
}

function navLabel(
  currentSite: Site,
  locale: string,
  item: Site['spec']['nav'][number],
): string {
  if (item.label !== undefined) {
    return localize(currentSite.spec, item.label, locale)
  }
  const id = item.to.replace(/^\/+|\/+$/g, '')
  const collection = currentSite.collections.find((c) => c.id === id)

  if (collection?.spec.title) {
    return localize(currentSite.spec, collection.spec.title, locale)
  }
  return humanizeSlug(id)
}

export const load = () => {
  const locale = getLocale()

  return {
    locale,
    homeHref: pathOf(site.spec, locale, ''),
    siteTitle: localize(site.spec, site.spec.site.title, locale),
    siteDescription: site.spec.site.description
      ? localize(site.spec, site.spec.site.description, locale)
      : undefined,
    siteLogo: site.spec.site.logo,
    siteSecondaryLogo: site.spec.site.secondary_logo,
    icons: resolveIcons(site.spec.site.icon),
    theme: site.spec.theme,
    repo: site.spec.repo,
    locales: site.spec.i18n.locales,
    nav: site.spec.nav.map((item) => ({
      label: navLabel(site, locale, item),
      href: isExternal(item.to)
        ? item.to
        : pathOf(site.spec, locale, item.to),
    })),
    versions: site.spec.versions.map((version) => ({
      label: localize(site.spec, version.label, locale),
      ...(version.url ? { url: version.url } : {}),
      current: version.current,
    })),
    isDocsSite: isDocsSite(site),
  }
}

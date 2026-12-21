import {
  locale as getLocale,
  localize,
  path as pathOf,
} from '@ekesti/prophecy'
import {
  buildSiteBanner,
  buildSiteFooter,
  buildSiteNav,
  buildSiteSocial,
  isDocsSite,
  resolveIcons,
} from '@ekesti/prophecy/internal'
import { site } from 'virtual:prophecy/server'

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
    head: site.spec.head,
    banner: buildSiteBanner(site, locale),
    social: buildSiteSocial(site, locale),
    theme: site.spec.theme,
    repo: site.spec.repo,
    footer: buildSiteFooter(site, locale),
    locales: site.spec.i18n.locales,
    languages: site.spec.i18n.locales.map((tag) => ({
      locale: tag,
      href: pathOf(site.spec, tag, ''),
    })),
    nav: buildSiteNav(site, locale),
    versions: site.spec.versions.map((version) => ({
      label: localize(site.spec, version.label, locale),
      ...(version.url ? { url: version.url } : {}),
      current: version.current,
    })),
    isDocsSite: isDocsSite(site),
  }
}

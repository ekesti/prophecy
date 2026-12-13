import { getLocale, localize } from '@ekesti/prophecy'
import { site } from 'virtual:prophecy/server'

export const load = () => {
  const locale = getLocale()

  return {
    locale,
    siteTitle: localize(site.spec, site.spec.site.title, locale),
    siteDescription: site.spec.site.description
      ? localize(site.spec, site.spec.site.description, locale)
      : undefined,
  }
}

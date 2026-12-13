import { getLocale, localize } from '@ekesti/prophecy'
import { site } from 'virtual:prophecy/server'

import type { LayoutServerLoad } from './$types'

export const load: LayoutServerLoad = () => {
  const locale = getLocale()

  return {
    locale,
    site_title: localize(site.spec, site.spec.site.title, locale),
  }
}

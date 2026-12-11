import { load_site } from '@ekesti/prophecy'
import type { Site } from '@ekesti/prophecy'

let site: Promise<Site> | undefined

/**
 * The resolved site, read once per process.
 */
export function get_site(): Promise<Site> {
  site ??= load_site('.')
  return site
}

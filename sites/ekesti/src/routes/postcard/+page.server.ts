import { link, parse_design } from '#lib/postcard/design.ts'

import type { PageServerLoad } from './$types'

export const prerender = false

export const load: PageServerLoad = ({ url }) => {
  const design = parse_design(url.searchParams)
  const image = new URL(link(design, '/postcard/image.png'), url).href
  return { design, image }
}

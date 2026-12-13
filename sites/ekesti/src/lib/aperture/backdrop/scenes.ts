import type { Scene } from '../frames/frames.ts'
import dusk_print from './dusk-print.webp'
import dusk from './dusk.webp'
import forest_print from './forest-print.webp'
import forest from './forest.webp'

/**
 * The scenes' photographs, by scene: what the backdrop dithers, what the
 * canvas's treated pictures show, and what the first load fetches before
 * the plate expands on a frame that shows one.
 */
export const PHOTOS = { forest, dusk } as const
export const PRINTS = { forest: forest_print, dusk: dusk_print } as const

/**
 * The photographs each scene needs.
 */
export function scene_images(scene: Scene, desktop: boolean): string[] {
  const sources = desktop ? PHOTOS : PRINTS
  return scene === 'none' ? [] : [sources[scene]]
}

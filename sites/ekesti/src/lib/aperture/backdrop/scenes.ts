import type { Scene } from '../frames/frames.ts'
import dusk from './dusk.webp'
import forest from './forest.webp'

/**
 * The scenes' photographs, by scene: what the backdrop dithers, what the
 * canvas's treated pictures show, and what the first load fetches before
 * the plate expands on a frame that shows one.
 */
export const PHOTOS = { forest, dusk } as const

/**
 * The photographs each scene needs.
 */
export const SCENES: Readonly<Record<Scene, readonly string[]>> = {
  none: [],
  forest: [forest],
  dusk: [dusk],
}

import {
  EKESTI_MARK,
  EKESTI_MARK_ASPECT,
  EKESTI_MARK_SIZE,
  ekestiFaviconDataUri,
  ekestiLogoDataUri,
  ekestiMarkSvg,
} from '#src/mark.ts'
import type { EkestiMarkSvgOptions } from '#src/mark.ts'
import {
  EKESTI_ACCENTS,
  EKESTI_PALETTE,
  isEkestiAccentName,
} from '#src/palette.ts'
import type { EkestiAccentName, EkestiAccentPair } from '#src/palette.ts'

/**
 * Convenience namespace aggregating Ekesti's vector mark and archival
 * palette.
 */
export const EKESTI_BRAND = {
  mark: EKESTI_MARK,
  markSize: EKESTI_MARK_SIZE,
  markAspect: EKESTI_MARK_ASPECT,
  palette: EKESTI_PALETTE,
  accents: EKESTI_ACCENTS,
} as const

export {
  EKESTI_ACCENTS,
  EKESTI_MARK,
  EKESTI_MARK_ASPECT,
  EKESTI_MARK_SIZE,
  EKESTI_PALETTE,
  ekestiFaviconDataUri,
  ekestiLogoDataUri,
  ekestiMarkSvg,
  isEkestiAccentName,
}

export type { EkestiAccentName, EkestiAccentPair, EkestiMarkSvgOptions }

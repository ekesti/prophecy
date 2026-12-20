/**
 * Ekesti archival color palette and typography stacks shared across Ekesti
 * websites, documentation portals, and standalone applications.
 */
export const EKESTI_PALETTE = {
  ink: '#171614',
  paper: '#e6dfd1',
  paperLight: '#f2ede3',
  vermilion: '#c8431f',
  signal: '#e07a52',
  forest: '#2d6a4f',
  forestSignal: '#6db892',
  dusk: '#b8561e',
  duskSignal: '#f09a5e',
  fonts: {
    display: "'Archivo Variable', 'Archivo', system-ui, sans-serif",
    sans: "'Inter Variable', 'Inter', system-ui, sans-serif",
    mono: "'IBM Plex Mono', ui-monospace, monospace",
  },
} as const

export interface EkestiAccentPair {
  readonly light: string
  readonly dark: string
}

/**
 * Built-in Ekesti product accent pairs tuned for light and dark surfaces.
 */
export const EKESTI_ACCENTS = {
  vermilion: {
    light: EKESTI_PALETTE.vermilion,
    dark: EKESTI_PALETTE.signal,
  },
  forest: {
    light: EKESTI_PALETTE.forest,
    dark: EKESTI_PALETTE.forestSignal,
  },
  dusk: {
    light: EKESTI_PALETTE.dusk,
    dark: EKESTI_PALETTE.duskSignal,
  },
} as const satisfies Record<string, EkestiAccentPair>

export type EkestiAccentName = keyof typeof EKESTI_ACCENTS

/**
 * Checks whether a string matches one of Ekesti's named product accents.
 */
export function isEkestiAccentName(
  value: string,
): value is EkestiAccentName {
  return Object.hasOwn(EKESTI_ACCENTS, value)
}

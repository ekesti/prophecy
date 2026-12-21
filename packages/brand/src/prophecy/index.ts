import { ekestiFaviconDataUri, ekestiLogoDataUri } from '#src/mark'
import {
  EKESTI_ACCENTS,
  EKESTI_PALETTE,
  isEkestiAccentName,
} from '#src/palette'
import type { EkestiAccentName, EkestiAccentPair } from '#src/palette'

export type Localized = string | Readonly<Record<string, string>>

export type ProphecyBrandIcon =
  | string
  | { readonly light: string; readonly dark: string }
  | { readonly svg: string; readonly tint: string }

export type ProphecyBrandLogo = ProphecyBrandIcon | false

export interface ProphecyBrandFonts {
  readonly display?: string
  readonly sans?: string
  readonly mono?: string
}

export type ProphecyBrandHeadTag =
  | {
      readonly tag: 'link' | 'meta'
      readonly attrs?: Readonly<Record<string, string | boolean>>
    }
  | {
      readonly tag: 'script'
      readonly attrs?: Readonly<Record<string, string | boolean>>
      readonly content?: string
    }

export interface ProphecyBrandDefaults {
  readonly site?: {
    readonly icon?: ProphecyBrandIcon
    readonly logo?: ProphecyBrandLogo
  }
  readonly theme?: {
    readonly accent?: string
    readonly accentDark?: string
    readonly fonts?: ProphecyBrandFonts
  }
  readonly footer?: {
    readonly note?: Localized
  }
}

/**
 * Prophecy 0.2 brand layer contract: bundles stylesheet specifiers,
 * site/theme/footer defaults, and optional head tags, layout slots, and MDC
 * components that a site can inherit and override.
 */
export interface ProphecyBrandLayer {
  readonly name: string
  readonly styles: readonly string[]
  readonly defaults: ProphecyBrandDefaults
  readonly head?: readonly ProphecyBrandHeadTag[]
  readonly slots?: Readonly<Record<string, unknown>>
  readonly components?: Readonly<Record<string, unknown>>
}

export interface EkestiBrandOptions {
  /**
   * Product accent: a built-in Ekesti accent name (`'vermilion'`,
   * `'forest'`, `'dusk'`), a custom CSS color string, or an explicit `{
   * light, dark }` pair.
   */
  readonly accent?: EkestiAccentName | (string & {}) | EkestiAccentPair
  /**
   * Optional dark-mode accent override when `accent` is a single CSS color.
   */
  readonly accentDark?: string
  /**
   * Snake-case alias for `accentDark`, matching `prophecy.toml`
   * `[theme.brand]` options.
   */
  readonly accent_dark?: string
  /**
   * Optional font stack overrides merged over Ekesti's default stacks.
   */
  readonly fonts?: ProphecyBrandFonts
  /**
   * Footer copyright/attribution note (string or locale map). Defaults to
   * `'© Ekesti Labs'`; pass `false` to omit a default footer note.
   */
  readonly footerNote?: Localized | false
  /**
   * Snake-case alias for `footerNote`, matching `prophecy.toml`
   * `[theme.brand]` options.
   */
  readonly footer_note?: Localized | false
  /**
   * Header logo override. Defaults to the Ekesti mark tinted with
   * `'currentColor'`; pass `false` to hide the default mark.
   */
  readonly logo?: ProphecyBrandLogo
  /**
   * Favicon override. Defaults to `ekestiFaviconDataUri()`.
   */
  readonly icon?: ProphecyBrandIcon
  /**
   * Optional `<head>` tags injected by the brand layer.
   */
  readonly head?: readonly ProphecyBrandHeadTag[]
  /**
   * Optional named layout slot overrides provided by the brand layer.
   */
  readonly slots?: Readonly<Record<string, unknown>>
  /**
   * Optional MDC component overrides provided by the brand layer.
   */
  readonly components?: Readonly<Record<string, unknown>>
}

const DEFAULT_FOOTER_NOTE = '© Ekesti Labs'
const BRAND_NAME = '@ekesti/brand/prophecy'
const BRAND_STYLES = ['@ekesti/brand/prophecy/theme.css'] as const

function resolve_accent_pair(accent: EkestiBrandOptions['accent']): {
  readonly accent: string
  readonly accentDark?: string
} {
  if (!accent) {
    return {
      accent: EKESTI_PALETTE.vermilion,
      accentDark: EKESTI_PALETTE.signal,
    }
  }
  if (typeof accent !== 'string') {
    return { accent: accent.light, accentDark: accent.dark }
  }
  if (isEkestiAccentName(accent)) {
    const pair = EKESTI_ACCENTS[accent]

    return { accent: pair.light, accentDark: pair.dark }
  }
  return { accent }
}

function resolve_accent(
  accent: EkestiBrandOptions['accent'],
  accentDark: string | undefined,
): { readonly accent: string; readonly accentDark?: string } {
  const base = resolve_accent_pair(accent)
  const dark = accentDark ?? base.accentDark

  return dark ? { accent: base.accent, accentDark: dark } : base
}

function resolve_footer(
  footerNote: Localized | false | undefined,
): ProphecyBrandDefaults['footer'] {
  if (footerNote === false) return undefined
  return { note: footerNote ?? DEFAULT_FOOTER_NOTE }
}

function resolve_extensions(
  options: EkestiBrandOptions,
): Pick<ProphecyBrandLayer, 'head' | 'slots' | 'components'> {
  return {
    ...(options.head ? { head: options.head } : {}),
    ...(options.slots ? { slots: options.slots } : {}),
    ...(options.components ? { components: options.components } : {}),
  }
}

function resolve_site_defaults(
  options: EkestiBrandOptions,
): NonNullable<ProphecyBrandDefaults['site']> {
  return {
    icon: options.icon ?? ekestiFaviconDataUri(),
    logo: options.logo ?? {
      svg: ekestiLogoDataUri(),
      tint: 'currentColor',
    },
  }
}

function resolve_theme_defaults(
  options: EkestiBrandOptions,
): NonNullable<ProphecyBrandDefaults['theme']> {
  const resolvedAccent = resolve_accent(
    options.accent,
    options.accentDark ?? options.accent_dark,
  )

  return {
    ...resolvedAccent,
    fonts: {
      ...EKESTI_PALETTE.fonts,
      ...options.fonts,
    },
  }
}

/**
 * Builds a Prophecy 0.2 brand layer preconfigured with Ekesti's archival
 * palette, vector mark, favicon, typography, and optional product accent.
 */
export function createEkestiBrand(
  options: EkestiBrandOptions = {},
): ProphecyBrandLayer {
  const footer = resolve_footer(options.footerNote ?? options.footer_note)

  return {
    name: BRAND_NAME,
    styles: BRAND_STYLES,
    defaults: {
      site: resolve_site_defaults(options),
      theme: resolve_theme_defaults(options),
      ...(footer ? { footer } : {}),
    },
    ...resolve_extensions(options),
  }
}

/**
 * Standard Prophecy 0.2 brand factory export for zero-TS `prophecy.toml`
 * `[theme.brand]` configuration.
 */
export const createBrand = createEkestiBrand

/**
 * Default Ekesti brand layer for zero-TS `prophecy.toml` sites:
 *
 * ```toml
 * [theme]
 * brand = "@ekesti/brand/prophecy"
 * ```
 */
export const ekestiBrand: ProphecyBrandLayer = createEkestiBrand()

export default ekestiBrand

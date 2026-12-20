import { describe, expect, test } from 'bun:test'
import { readFileSync } from 'node:fs'
import { resolve } from 'node:path'

import {
  EKESTI_ACCENTS,
  EKESTI_BRAND,
  EKESTI_MARK,
  EKESTI_MARK_ASPECT,
  EKESTI_MARK_SIZE,
  EKESTI_PALETTE,
  ekestiFaviconDataUri,
  ekestiLogoDataUri,
  ekestiMarkSvg,
} from '#src/index.ts'
import duskDefault, { ekestiDuskBrand } from '#src/prophecy/dusk.ts'
import forestDefault, { ekestiForestBrand } from '#src/prophecy/forest.ts'
import defaultBrand, {
  createBrand,
  createEkestiBrand,
  ekestiBrand,
} from '#src/prophecy/index.ts'

describe('Ekesti mark and palette', () => {
  test('exposes canonical dimensions, aspect ratio, and palette tokens', () => {
    expect(EKESTI_MARK_SIZE).toEqual({ width: 248, height: 160 })
    expect(EKESTI_MARK_ASPECT).toBeCloseTo(1.55, 6)
    expect(EKESTI_MARK.startsWith('M233.419 0')).toBe(true)
    expect(EKESTI_PALETTE.ink).toBe('#171614')
    expect(EKESTI_PALETTE.paper).toBe('#e6dfd1')
    expect(EKESTI_PALETTE.paperLight).toBe('#f2ede3')
    expect(EKESTI_PALETTE.vermilion).toBe('#c8431f')
    expect(EKESTI_PALETTE.signal).toBe('#e07a52')
    expect(EKESTI_PALETTE.forest).toBe('#2d6a4f')
    expect(EKESTI_PALETTE.forestSignal).toBe('#6db892')
    expect(EKESTI_PALETTE.dusk).toBe('#b8561e')
    expect(EKESTI_PALETTE.duskSignal).toBe('#f09a5e')
    expect(EKESTI_BRAND.palette).toBe(EKESTI_PALETTE)
    expect(EKESTI_BRAND.accents).toBe(EKESTI_ACCENTS)
  })

  test('renders a clean bare inline SVG by default', () => {
    const svg = ekestiMarkSvg()

    expect(svg).toContain('viewBox="0 0 248 160"')
    expect(svg).toContain('fill="currentColor"')
    expect(svg).toContain('fill-rule="evenodd"')
    expect(svg).toContain(`d="${EKESTI_MARK}"`)
    expect(svg).not.toContain('<rect')
  })

  test('renders a padded rounded badge SVG with optional stroke', () => {
    const svg = ekestiMarkSvg({
      fill: EKESTI_PALETTE.paper,
      bg: EKESTI_PALETTE.ink,
      radius: 56,
      padding: 20,
      stroke: 'rgba(230, 223, 209, 0.22)',
    })

    expect(svg).toContain('viewBox="0 0 288 288"')
    expect(svg).toContain(
      '<rect x="4" y="4" width="280" height="280" rx="56" fill="#171614" stroke="rgba(230, 223, 209, 0.22)" stroke-width="8"/>',
    )
    expect(svg).toContain('transform="translate(20 64)"')
    expect(svg).toContain('fill="#e6dfd1"')
  })

  test('encodes favicon and logo data URIs cleanly', () => {
    const favicon = ekestiFaviconDataUri()
    const decodedFavicon = decodeURIComponent(
      favicon.slice('data:image/svg+xml,'.length),
    )

    expect(favicon.startsWith('data:image/svg+xml,')).toBe(true)
    expect(decodedFavicon).toContain('viewBox="0 0 288 288"')
    expect(decodedFavicon).toContain('fill="#171614"')
    expect(decodedFavicon).toContain('fill="#e6dfd1"')
    expect(decodedFavicon).toContain('stroke=')

    const logo = ekestiLogoDataUri()
    const decodedLogo = decodeURIComponent(
      logo.slice('data:image/svg+xml,'.length),
    )

    expect(logo.startsWith('data:image/svg+xml,')).toBe(true)
    expect(decodedLogo).toContain('viewBox="0 0 248 160"')
    expect(decodedLogo).toContain('fill="#171614"')
    expect(decodedLogo).not.toContain('<rect')
  })
})

describe('Prophecy brand layer (@ekesti/brand/prophecy)', () => {
  test('exports default ekestiBrand with expected contract', () => {
    expect(defaultBrand).toBe(ekestiBrand)
    expect(ekestiBrand.name).toBe('@ekesti/brand/prophecy')
    expect(ekestiBrand.styles).toEqual(['@ekesti/brand/prophecy/theme.css'])
    expect(ekestiBrand.defaults).toEqual({
      site: {
        icon: ekestiFaviconDataUri(),
        logo: {
          svg: ekestiLogoDataUri(),
          tint: 'currentColor',
        },
      },
      theme: {
        accent: '#c8431f',
        accentDark: '#e07a52',
        fonts: EKESTI_PALETTE.fonts,
      },
      footer: {
        note: '© Ekesti Labs',
      },
    })
  })

  test('supports named Ekesti product accents', () => {
    const forest = createEkestiBrand({ accent: 'forest' })
    const dusk = createEkestiBrand({ accent: 'dusk' })

    expect(forest.defaults.theme).toMatchObject({
      accent: '#2d6a4f',
      accentDark: '#6db892',
    })
    expect(dusk.defaults.theme).toMatchObject({
      accent: '#b8561e',
      accentDark: '#f09a5e',
    })
  })

  test('supports custom hex and explicit light/dark accent pairs', () => {
    const custom = createEkestiBrand({ accent: '#2563eb' })
    const customPair = createEkestiBrand({
      accent: { light: '#1d4ed8', dark: '#60a5fa' },
    })
    const customWithDark = createEkestiBrand({
      accent: '#2563eb',
      accentDark: '#93c5fd',
    })

    expect(custom.defaults.theme).toEqual({
      accent: '#2563eb',
      fonts: EKESTI_PALETTE.fonts,
    })
    expect(customPair.defaults.theme).toMatchObject({
      accent: '#1d4ed8',
      accentDark: '#60a5fa',
    })
    expect(customWithDark.defaults.theme).toMatchObject({
      accent: '#2563eb',
      accentDark: '#93c5fd',
    })
  })

  test('supports overriding logo, icon, fonts, and disabling footer note', () => {
    const custom = createEkestiBrand({
      logo: false,
      icon: '/custom-icon.svg',
      footerNote: false,
      fonts: { mono: "'JetBrains Mono', monospace" },
    })

    expect(custom.defaults).toEqual({
      site: {
        icon: '/custom-icon.svg',
        logo: false,
      },
      theme: {
        accent: '#c8431f',
        accentDark: '#e07a52',
        fonts: {
          display: EKESTI_PALETTE.fonts.display,
          sans: EKESTI_PALETTE.fonts.sans,
          mono: "'JetBrains Mono', monospace",
        },
      },
    })
  })

  test('exports createBrand alias with snake_case TOML options, Localized footer notes, and extension hooks', () => {
    expect(createBrand).toBe(createEkestiBrand)

    const localized = createBrand({
      accent: '#2563eb',
      accent_dark: '#93c5fd',
      footer_note: {
        'en': '© Ekesti Labs',
        'zh-Hans': '© Ekesti 实验室',
      },
      head: [
        {
          tag: 'link',
          attrs: { rel: 'preconnect', href: 'https://fonts.example.com' },
        },
      ],
      slots: { footerBefore: 'FooterSlot' },
      components: { Badge: 'BadgeComponent' },
    })

    expect(localized.defaults.theme).toMatchObject({
      accent: '#2563eb',
      accentDark: '#93c5fd',
    })
    expect(localized.defaults.footer).toEqual({
      note: {
        'en': '© Ekesti Labs',
        'zh-Hans': '© Ekesti 实验室',
      },
    })
    expect(localized.head).toEqual([
      {
        tag: 'link',
        attrs: { rel: 'preconnect', href: 'https://fonts.example.com' },
      },
    ])
    expect(localized.slots).toEqual({ footerBefore: 'FooterSlot' })
    expect(localized.components).toEqual({ Badge: 'BadgeComponent' })

    const noFooter = createBrand({ footer_note: false })

    expect(noFooter.defaults.footer).toBeUndefined()
  })

  test('exports ./prophecy/forest and ./prophecy/dusk subpath presets', () => {
    expect(forestDefault).toBe(ekestiForestBrand)
    expect(ekestiForestBrand.name).toBe('@ekesti/brand/prophecy')
    expect(ekestiForestBrand.styles).toEqual([
      '@ekesti/brand/prophecy/theme.css',
    ])
    expect(ekestiForestBrand.defaults.theme).toMatchObject({
      accent: '#2d6a4f',
      accentDark: '#6db892',
    })

    expect(duskDefault).toBe(ekestiDuskBrand)
    expect(ekestiDuskBrand.name).toBe('@ekesti/brand/prophecy')
    expect(ekestiDuskBrand.styles).toEqual([
      '@ekesti/brand/prophecy/theme.css',
    ])
    expect(ekestiDuskBrand.defaults.theme).toMatchObject({
      accent: '#b8561e',
      accentDark: '#f09a5e',
    })
  })
})

describe('CSS cascade layer contract', () => {
  test('theme.css declares prophecy.brand layer, accent hooks, and single-accent color-mix fallback', () => {
    const themePath = resolve(import.meta.dir, '../src/prophecy/theme.css')
    const css = readFileSync(themePath, 'utf8')

    expect(css).toContain(
      '@layer prophecy.ui, prophecy.tokens, prophecy.base, prophecy.prose, prophecy.components, prophecy.brand, prophecy.user;',
    )
    expect(css).toContain('@layer prophecy.brand {')
    expect(css).toContain('--ekesti-accent')
    expect(css).toContain('--ekesti-accent-dark')
    expect(css).toContain('--p-user-accent-dark')
    expect(css).toContain('color-mix(')
    expect(css).toContain(
      'var(--p-user-accent, var(--ekesti-accent, #d85115))',
    )
    expect(css).toContain('.p-brand-mark')
    expect(css).toContain('aspect-ratio: var(--ekesti-mark-aspect, 1.55);')
  })

  test('brand.css defines standalone --ekesti-* custom properties', () => {
    const brandPath = resolve(import.meta.dir, '../src/brand.css')
    const css = readFileSync(brandPath, 'utf8')

    expect(css).toContain('--ekesti-ink: #171614;')
    expect(css).toContain('--ekesti-paper: #e6dfd1;')
    expect(css).toContain('--ekesti-vermilion: #c8431f;')
    expect(css).toContain('--ekesti-signal: #e07a52;')
    expect(css).toContain('--ekesti-font-display:')
  })
})

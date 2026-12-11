import { describe, expect, it } from 'bun:test'

import { locale_chain, localize, path_of } from '#src/i18n.ts'
import { coverage, find_entry, resolve_site } from '#src/resolve.ts'
import type { Site } from '#src/resolve.ts'
import { make_site, MINIMAL, MULTI } from '#test/site.ts'

async function multi_site(): Promise<Site> {
  const root = await make_site({
    'prophecy.toml': MULTI,
    'content/en/index.md': '',
    'content/en/guide.md': '',
    'content/en/about.md': '',
    'content/ja/index.md': '',
    'content/zh-Hans/guide.md': '',
  })
  const { site } = await resolve_site(root)

  if (!site) throw new Error('Expected a site')
  return site
}

describe('locale_chain', () => {
  it('follows fallbacks and ends at the default', async () => {
    const { spec } = await multi_site()

    expect(locale_chain(spec, 'zh-Hant')).toEqual([
      'zh-Hant',
      'zh-Hans',
      'en',
    ])
    expect(locale_chain(spec, 'ja')).toEqual(['ja', 'en'])
    expect(locale_chain(spec, 'en')).toEqual(['en'])
  })
})

describe('localize', () => {
  it('picks the nearest translation', async () => {
    const { spec } = await multi_site()
    const text = { 'en': 'Guide', 'zh-Hans': '指南' }

    expect(localize(spec, text, 'zh-Hant')).toBe('指南')
    expect(localize(spec, text, 'ja')).toBe('Guide')
    expect(localize(spec, 'Plain', 'ja')).toBe('Plain')
  })
})

describe('path_of', () => {
  it('prefixes every locale but the default', async () => {
    const { spec } = await multi_site()

    expect(path_of(spec, 'en', '')).toBe('/')
    expect(path_of(spec, 'en', 'guide/install')).toBe('/guide/install')
    expect(path_of(spec, 'ja', '')).toBe('/ja')
    expect(path_of(spec, 'zh-Hans', 'guide')).toBe('/zh-Hans/guide')
  })

  it('never prefixes a single-locale site', async () => {
    const root = await make_site({
      'prophecy.toml': MINIMAL,
      'content/en/index.md': '',
    })
    const { site } = await resolve_site(root)

    expect(site && path_of(site.spec, 'en', 'about')).toBe('/about')
  })
})

describe('find_entry', () => {
  it('serves the locale itself, then its fallbacks', async () => {
    const site = await multi_site()

    expect(find_entry(site, 'ja', '')).toMatchObject({
      entry: { locale: 'ja' },
      fallback: false,
    })
    expect(find_entry(site, 'zh-Hant', 'guide')).toMatchObject({
      entry: { locale: 'zh-Hans' },
      fallback: true,
    })
    expect(find_entry(site, 'ja', 'about')).toMatchObject({
      entry: { locale: 'en' },
      fallback: true,
    })
    expect(find_entry(site, 'ja', 'missing')).toBeUndefined()
  })
})

describe('coverage', () => {
  it('counts translated entries per locale', async () => {
    const site = await multi_site()

    expect(coverage(site)).toEqual([
      {
        locale: 'ja',
        translated: 1,
        total: 3,
        missing: ['about', 'guide'],
      },
      {
        locale: 'zh-Hans',
        translated: 1,
        total: 3,
        missing: ['', 'about'],
      },
      {
        locale: 'zh-Hant',
        translated: 0,
        total: 3,
        missing: ['', 'about', 'guide'],
      },
    ])
  })
})

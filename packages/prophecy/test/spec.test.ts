import { describe, expect, it } from 'bun:test'

import { load_spec } from '#src/spec/load.ts'
import { make_site, messages, MINIMAL } from '#test/site.ts'

async function load(files: Record<string, string>) {
  return load_spec(await make_site(files))
}

function with_site(extra: string): Record<string, string> {
  return { 'prophecy.toml': `${MINIMAL}${extra}` }
}

describe('load_spec', () => {
  it('fills defaults for a minimal spec', async () => {
    const { spec, diagnostics } = await load({ 'prophecy.toml': MINIMAL })

    expect(diagnostics).toEqual([])
    expect(spec?.i18n).toEqual({
      default: 'en',
      locales: ['en'],
      fallback: {},
    })
    expect(spec?.theme.scheme).toBe('auto')
    expect(spec?.nav).toEqual([])
  })

  it('reports a missing spec file', async () => {
    const { spec, diagnostics } = await load({})

    expect(spec).toBeUndefined()
    expect(diagnostics).toMatchObject([
      { level: 'error', file: 'prophecy.toml', message: 'File not found' },
    ])
  })

  it('reports TOML syntax errors with their position', async () => {
    const { diagnostics } = await load({ 'prophecy.toml': 'site = {' })

    expect(diagnostics[0]?.message).toContain('1:')
  })

  it('asks for the spec format when it is missing', async () => {
    const { diagnostics } = await load({
      'prophecy.toml': '[site]\nid = "tiny"\ntitle = "Tiny"\n',
    })

    expect(messages(diagnostics)).toEqual([
      'Declare the spec format: prophecy = 1',
    ])
  })

  it('refuses a newer spec format', async () => {
    const { diagnostics } = await load({
      'prophecy.toml': MINIMAL.replace('prophecy = 1', 'prophecy = 2'),
    })

    expect(diagnostics[0]?.message).toContain('newer than this release')
  })

  it('rejects unknown keys with their path', async () => {
    const { diagnostics } = await load(with_site('colour = "red"\n'))

    expect(diagnostics).toMatchObject([{ path: 'site' }])
    expect(diagnostics[0]?.message).toContain('colour')
  })

  it('rejects an invalid site id', async () => {
    const { diagnostics } = await load({
      'prophecy.toml': MINIMAL.replace('"tiny"', '"Tiny Site"'),
    })

    expect(diagnostics).toMatchObject([{ path: 'site.id' }])
  })
})

describe('locales', () => {
  it('asks for canonical tags', async () => {
    const { diagnostics } = await load(
      with_site('[i18n]\nlocales = ["en", "zh-hans"]\n'),
    )

    expect(messages(diagnostics)).toEqual([
      'Write "zh-hans" in canonical form "zh-Hans"',
    ])
  })

  it('rejects tags that are not BCP 47', async () => {
    const { diagnostics } = await load(
      with_site('[i18n]\nlocales = ["en", "not a tag"]\n'),
    )

    expect(messages(diagnostics)).toEqual([
      '"not a tag" is not a BCP 47 locale',
    ])
  })

  it('requires the default locale among the locales', async () => {
    const { diagnostics } = await load(
      with_site('[i18n]\nlocales = ["ja"]\n'),
    )

    expect(messages(diagnostics)).toEqual([
      'The default locale "en" must be in i18n.locales',
    ])
  })

  it.each([
    [
      'an unknown locale',
      'fallback = { ja = "fr" }',
      'Unknown locale "fr"',
    ],
    [
      'the default locale',
      'fallback = { en = "ja" }',
      'The default locale has no fallback',
    ],
    [
      'a loop',
      'fallback = { ja = "ko", ko = "ja" }',
      'Fallback from "ja" loops',
    ],
  ])('rejects a fallback to %s', async (_name, fallback, message) => {
    const { diagnostics } = await load(
      with_site(`[i18n]\nlocales = ["en", "ja", "ko"]\n${fallback}\n`),
    )

    expect(messages(diagnostics)).toContain(message)
  })
})

describe('localized text', () => {
  it('requires the default locale and known locales', async () => {
    const { diagnostics } = await load({
      'prophecy.toml': `prophecy = 1
[site]
id = "tiny"
title = { ja = "小さい", fr = "Petit" }
[i18n]
locales = ["en", "ja"]
`,
    })

    expect(messages(diagnostics)).toEqual([
      'Unknown locale "fr"',
      'Missing the default locale "en"',
    ])
    expect(diagnostics[0]?.path).toBe('site.title')
  })
})

describe('collections', () => {
  it('merges inline and file collections', async () => {
    const { spec, sources } = await load({
      ...with_site('[collections.journal]\npreset = "blog"\nfeed = true\n'),
      'content/guide.toml': 'preset = "docs"\n',
    })

    expect(Object.keys(spec?.collections ?? {}).toSorted()).toEqual([
      'guide',
      'journal',
    ])
    expect(spec?.collections.journal?.feed).toBe(true)
    expect(sources).toEqual({
      guide: { file: 'content/guide.toml' },
      journal: { file: 'prophecy.toml', path: 'collections.journal' },
    })
  })

  it('rejects a collection defined twice', async () => {
    const { diagnostics } = await load({
      ...with_site('[collections.guide]\npreset = "docs"\n'),
      'content/guide.toml': 'preset = "docs"\n',
    })

    expect(diagnostics).toMatchObject([
      {
        file: 'content/guide.toml',
        message: 'Collection "guide" is also defined in prophecy.toml',
      },
    ])
  })

  it('rejects a collection named like a locale', async () => {
    const { diagnostics } = await load({
      ...with_site('[i18n]\nlocales = ["en", "ja"]\n'),
      'content/ja.toml': 'preset = "docs"\n',
    })

    expect(messages(diagnostics)).toEqual([
      'Collection "ja" is named like a locale',
    ])
  })

  it('rejects badly named collection files', async () => {
    const { diagnostics } = await load({
      'prophecy.toml': MINIMAL,
      'content/My Guide.toml': 'preset = "docs"\n',
    })

    expect(diagnostics).toMatchObject([{ file: 'content/My Guide.toml' }])
  })

  it('requires a preset', async () => {
    const { diagnostics } = await load({
      'prophecy.toml': MINIMAL,
      'content/guide.toml': 'title = "Guide"\n',
    })

    expect(diagnostics).toMatchObject([
      { file: 'content/guide.toml', path: 'preset' },
    ])
  })
})

describe('nav and versions', () => {
  it('takes a nav label from the collection title', async () => {
    const { diagnostics } = await load({
      ...with_site('[[nav]]\nto = "/guide"\n[[nav]]\nto = "/about"\n'),
      'content/guide.toml': 'preset = "docs"\ntitle = "Guide"\n',
    })

    expect(diagnostics).toMatchObject([
      {
        path: 'nav[1]',
        message: 'Add a label, or point at a collection with a title',
      },
    ])
  })

  it('allows one current version only', async () => {
    const { diagnostics } = await load(
      with_site(
        '[[versions]]\nlabel = "v2"\ncurrent = true\n[[versions]]\nlabel = "v1"\ncurrent = true\n',
      ),
    )

    expect(messages(diagnostics)).toEqual([
      'Only one version can be current',
    ])
  })

  it('supports disabling site.logo and setting site.secondary_logo', async () => {
    const { spec, diagnostics } = await load({
      'prophecy.toml': `${MINIMAL}logo = false\nsecondary_logo = { svg = "/mark.svg", tint = "currentColor" }\n`,
    })

    expect(diagnostics).toEqual([])
    expect(spec?.site.logo).toBe(false)
    expect(spec?.site.secondary_logo).toEqual({
      svg: '/mark.svg',
      tint: 'currentColor',
    })
  })

  it('supports optional theme.fonts overrides', async () => {
    const { spec, diagnostics } = await load(
      with_site(
        '[theme.fonts]\ndisplay = "\'Archivo Variable\', system-ui, sans-serif"\nsans = "\'Inter Variable\', system-ui, sans-serif"\nmono = "\'IBM Plex Mono\', ui-monospace, monospace"\n',
      ),
    )

    expect(diagnostics).toEqual([])
    expect(spec?.theme.fonts).toEqual({
      display: "'Archivo Variable', system-ui, sans-serif",
      sans: "'Inter Variable', system-ui, sans-serif",
      mono: "'IBM Plex Mono', ui-monospace, monospace",
    })
  })

  it('supports footer link groups', async () => {
    const { spec, diagnostics } = await load(
      with_site(
        '[footer]\nnote = "Copyright © 2026"\n[[footer.groups]]\ntitle = "Docs"\nlinks = [{ label = "Guides", to = "/guides" }]\n',
      ),
    )

    expect(diagnostics).toEqual([])
    expect(spec?.footer).toEqual({
      note: 'Copyright © 2026',
      groups: [
        { title: 'Docs', links: [{ label: 'Guides', to: '/guides' }] },
      ],
    })
  })
})

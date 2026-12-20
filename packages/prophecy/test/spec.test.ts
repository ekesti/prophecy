import { describe, expect, it } from 'bun:test'

import { load_spec } from '#src/spec/load.ts'

import { make_site, messages, MINIMAL } from './site.ts'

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

  it('supports 0.2 schema fields: social, theme brand/css/grain, head, banner, vars, plugins, docs groups', async () => {
    const { spec, diagnostics } = await load({
      'prophecy.toml': `prophecy = 1
plugins = ["@ekesti/prophecy-benchmark"]

[site]
id = "tiny"
title = "Tiny"

[[site.social]]
label = "GitHub"
icon = "github"
href = "https://github.com/acme/docs"

[theme]
accent = "#2563eb"
accent_dark = "#60a5fa"
grain = false
css = "./src/custom.css"
brand = "@ekesti/brand/prophecy"

[[head]]
tag = "link"
attrs = { rel = "preconnect", href = "https://fonts.example.com", crossorigin = true }

[banner]
id = "v02"
text = "Prophecy 0.2 is out!"
to = "/changelog"
tone = "info"
dismissible = true

[vars]
version = "0.2.0"
stable = true
port = 4179
`,
      'content/guides.toml': `preset = "docs"
title = "Guides"
last_updated = true
ai_actions = false
image_zoom = false

[groups.basics]
title = "Basics"
collapsed = true
badge = "Core"
`,
    })

    expect(diagnostics).toEqual([])
    if (!spec) throw new Error('expected spec')
    expect(spec.site.social).toEqual([
      {
        label: 'GitHub',
        icon: 'github',
        href: 'https://github.com/acme/docs',
      },
    ])
    expect(spec.theme).toMatchObject({
      accent: '#2563eb',
      accent_dark: '#60a5fa',
      grain: false,
      css: './src/custom.css',
      brand: '@ekesti/brand/prophecy',
    })
    expect(spec.head).toEqual([
      {
        tag: 'link',
        attrs: {
          rel: 'preconnect',
          href: 'https://fonts.example.com',
          crossorigin: true,
        },
      },
    ])
    expect(spec.banner).toEqual({
      id: 'v02',
      text: 'Prophecy 0.2 is out!',
      to: '/changelog',
      tone: 'info',
      dismissible: true,
    })
    expect(spec.vars).toEqual({
      version: '0.2.0',
      stable: true,
      port: 4179,
    })
    expect(spec.plugins).toEqual(['@ekesti/prophecy-benchmark'])
    expect(spec.collections.guides).toMatchObject({
      preset: 'docs',
      last_updated: true,
      ai_actions: false,
      image_zoom: false,
      groups: {
        basics: { title: 'Basics', collapsed: true, badge: 'Core' },
      },
    })
  })

  it('validates docs collections strictly and rejects unknown presets', async () => {
    const strict_docs = await load({
      'prophecy.toml': MINIMAL,
      'content/guides.toml': 'preset = "docs"\nbogus_flag = true\n',
    })

    expect(strict_docs.diagnostics).toMatchObject([
      { file: 'content/guides.toml' },
    ])
    expect(strict_docs.diagnostics[0]?.message).toContain('bogus_flag')

    const bad_presets = await load({
      'prophecy.toml': `${MINIMAL}preset = "unknown-site"\n[collections.docs]\npreset = "unknown-col"\n`,
    })

    expect(messages(bad_presets.diagnostics)).toEqual([
      'Unknown site preset "unknown-site"; expected one of: docs',
      'Unknown collection preset "unknown-col"; expected one of: docs, blog, pages',
    ])
  })

  it('validates localized strings on footer, banner, social, and docs groups', async () => {
    const { diagnostics } = await load({
      'prophecy.toml': `${MINIMAL}[[site.social]]
label = { ja = "ギットハブ" }
href = "https://github.com/acme/docs"
[i18n]
locales = ["en", "ja"]
[banner]
id = "b1"
text = { fr = "Bonjour" }
[footer]
note = { ja = "著作権" }
[[footer.groups]]
title = { fr = "Liens" }
links = [{ label = { ja = "ホーム" }, to = "/" }]
`,
      'content/guides.toml': `preset = "docs"
[groups.start]
title = { ja = "開始" }
`,
    })

    expect(diagnostics.map(({ path }) => path)).toEqual([
      'banner.text',
      'banner.text',
      'site.social[0].label',
      'footer.note',
      'footer.groups[0].title',
      'footer.groups[0].title',
      'footer.groups[0].links[0].label',
      'groups.start.title',
    ])
  })

  it('validates [[head]] as a discriminated union and blocks unsafe attrs and void-tag content', async () => {
    const void_content = await load({
      'prophecy.toml': `${MINIMAL}[[head]]
tag = "meta"
attrs = { name = "x" }
content = "forbidden"
`,
    })

    expect(void_content.spec).toBeUndefined()
    expect(void_content.diagnostics.length).toBeGreaterThan(0)

    const link_content = await load({
      'prophecy.toml': `${MINIMAL}[[head]]
tag = "link"
attrs = { rel = "preconnect", href = "https://example.com" }
content = "forbidden"
`,
    })

    expect(link_content.spec).toBeUndefined()

    const bad_attr_name = await load({
      'prophecy.toml': `${MINIMAL}[[head]]
tag = "script"
attrs = { "x><img" = "" }
content = "console.log(1)"
`,
    })

    expect(bad_attr_name.spec).toBeUndefined()
    expect(bad_attr_name.diagnostics[0]?.message).toContain('Invalid HTML')

    const event_attr = await load({
      'prophecy.toml': `${MINIMAL}[[head]]
tag = "link"
attrs = { rel = "stylesheet", href = "/a.css", onLoad = "alert(1)" }
`,
    })

    expect(event_attr.spec).toBeUndefined()
    expect(event_attr.diagnostics[0]?.message).toContain('event handler')

    const valid_script = await load({
      'prophecy.toml': `${MINIMAL}[[head]]
tag = "script"
attrs = { type = "module", "data-site" = "docs", defer = true }
content = "console.log('ok')"
`,
    })

    expect(valid_script.diagnostics).toEqual([])
    expect(valid_script.spec?.head).toEqual([
      {
        tag: 'script',
        attrs: { 'type': 'module', 'data-site': 'docs', 'defer': true },
        content: "console.log('ok')",
      },
    ])
  })

  it('supports parameterized [theme.brand] object tables with from + options', async () => {
    const { spec, diagnostics } = await load({
      'prophecy.toml': `${MINIMAL}[theme.brand]
from = "@ekesti/brand/prophecy"
accent = "forest"
footer_note = false
`,
    })

    expect(diagnostics).toEqual([])
    expect(spec?.theme.brand).toEqual({
      from: '@ekesti/brand/prophecy',
      accent: 'forest',
      footer_note: false,
    })
  })
})

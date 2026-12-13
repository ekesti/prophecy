import { describe, expect, it } from 'bun:test'

import { z } from 'zod'

import { check_data_refs, collect_site_data } from '#src/data/collect.ts'
import { data } from '#src/data/define.ts'
import {
  data_coverage,
  deep_merge,
  find_data,
  require_data,
} from '#src/data/resolve.ts'
import { delocalize_path, locale_of } from '#src/i18n.ts'
import { resolve_site } from '#src/resolve.ts'
import { lookup_string, with_runtime } from '#src/runtime.ts'
import {
  check_strings,
  collect_site_strings,
  extract_strings_from_source,
  string_coverage,
} from '#src/strings/collect.ts'
import { format_template, strings } from '#src/strings/define.ts'
import {
  extractStrings,
  prophecy,
  serializeSite,
  VIRTUAL_STRINGS_ID,
} from '#src/vite.ts'
import { make_site, messages, MINIMAL, MULTI } from '#test/site.ts'

async function resolve(files: Record<string, string>) {
  return resolve_site(await make_site(files))
}

describe('deep_merge', () => {
  it('merges nested tables while replacing arrays and scalars whole', () => {
    const merged = deep_merge(
      {
        title: 'Base',
        tags: ['a', 'b'],
        card: { preset: 'portal', href: '/projects', name: 'Projects' },
      },
      {
        tags: ['x'],
        card: { name: '项目' },
      },
    )

    expect(merged).toEqual({
      title: 'Base',
      tags: ['x'],
      card: { preset: 'portal', href: '/projects', name: '项目' },
    })
  })
})

describe('unified content/_data and _strings.toml layout', () => {
  it('treats content/_data as optional', async () => {
    const { site, diagnostics } = await resolve({
      'prophecy.toml': MINIMAL,
      'content/en/index.md': '',
    })

    expect(diagnostics).toEqual([])
    expect(site?.data.base.size).toBe(0)
  })

  it('keeps collections, subfolders, _data, and _strings.toml cleanly isolated', async () => {
    const { site, diagnostics } = await resolve({
      'prophecy.toml': MULTI,
      'content/writing.toml': 'preset = "blog"\n',
      'content/_data/pages/writing.toml': 'accent = "#f09a5e"\n',
      'content/en/index.md': '',
      'content/en/writing/01-hello.md': '+++\ntitle = "Hello"\n+++\n',
      'content/en/_data/pages/writing.toml': 'heading = "Writing"\n',
      'content/en/_data/notes.md': '# Not a routed page\n',
      'content/en/_strings.toml': 'search = "Search"\n',
      'content/ja/_data/pages/writing.toml': 'heading = "記事"\n',
      'content/ja/_strings.toml': 'search = "検索"\n',
    })

    expect(diagnostics.map(({ file, message }) => [file, message])).toEqual(
      [['content/en/_data/notes.md', 'Data files must use .toml']],
    )
    expect(site).toBeDefined()
    if (!site) return

    // Markdown entries skip `_data/` and keep collection entries intact.
    expect([...(site.entries.get('en')?.keys() ?? [])].toSorted()).toEqual([
      '',
      'writing/hello',
    ])
    expect(site.collections.map((c) => c.id)).toEqual(['writing'])

    // Nested `_data` subfolder resolves cleanly without clashing with collection `writing`.
    expect(find_data(site, 'ja', 'pages/writing')?.data).toEqual({
      accent: '#f09a5e',
      heading: '記事',
    })
  })

  it('rejects non-toml files inside content/_data', async () => {
    const { diagnostics } = await resolve({
      'prophecy.toml': MINIMAL,
      'content/en/index.md': '',
      'content/_data/notes.json': '{}',
    })

    expect(diagnostics.map(({ file, message }) => [file, message])).toEqual(
      [['content/_data/notes.json', 'Data files must use .toml']],
    )
  })

  it('reports orphan translations in content/<locale>/_data', async () => {
    const { diagnostics } = await resolve({
      'prophecy.toml': MULTI,
      'content/en/index.md': '',
      'content/en/_data/home.toml': 'title = "Home"\n',
      'content/ja/_data/extra.toml': 'title = "余分"\n',
    })

    expect(messages(diagnostics)).toEqual([
      'No counterpart in content/en/_data or content/_data/extra.toml; translations reuse existing data keys',
    ])
  })

  it('accepts _strings.toml in any locale without requiring a default _strings.toml', async () => {
    const { diagnostics } = await resolve({
      'prophecy.toml': MULTI,
      'content/en/index.md': '',
      'content/ja/_strings.toml': 'search = "検索"\n',
    })

    expect(diagnostics).toEqual([])
  })

  it('accepts translations whose counterpart is in content/_data only', async () => {
    const { diagnostics } = await resolve({
      'prophecy.toml': MULTI,
      'content/en/index.md': '',
      'content/_data/home.toml': 'org = "ekesti"\n',
      'content/ja/_data/home.toml': 'label = "ホーム"\n',
    })

    expect(diagnostics).toEqual([])
  })

  it('reports malformed TOML files in content/_data', async () => {
    const { diagnostics } = await resolve({
      'prophecy.toml': MINIMAL,
      'content/en/index.md': '',
      'content/_data/broken.toml': 'title = "unclosed\n',
    })

    expect(diagnostics).toMatchObject([
      { level: 'error', file: 'content/_data/broken.toml' },
    ])
  })
})

describe('find_data and fallback chains', () => {
  const schema = z.object({
    org: z.string(),
    card: z.object({
      href: z.string(),
      name: z.string(),
      note: z.string(),
    }),
    lines: z.array(z.string()),
  })

  it('merges content/_data, default locale, fallback chain, and requested locale', async () => {
    const { site, diagnostics } = await resolve({
      'prophecy.toml': MULTI,
      'content/en/index.md': '',
      'content/_data/home.toml':
        'org = "ekesti"\n[card]\nhref = "/projects"\n',
      'content/en/_data/home.toml':
        'lines = ["one", "two"]\n[card]\nname = "Projects"\nnote = "Tools"\n',
      'content/zh-Hans/_data/home.toml':
        'lines = ["一"]\n[card]\nname = "项目"\n',
      'content/zh-Hant/_data/home.toml': '[card]\nnote = "工具"\n',
    })

    expect(diagnostics).toEqual([])
    expect(site).toBeDefined()
    if (!site) return

    const hant = require_data(site, 'zh-Hant', 'home', schema)
    expect(hant.fallback).toBe(false)
    expect(hant.sources).toEqual([
      'content/_data/home.toml',
      'content/en/_data/home.toml',
      'content/zh-Hans/_data/home.toml',
      'content/zh-Hant/_data/home.toml',
    ])
    expect(hant.data).toEqual({
      org: 'ekesti',
      card: { href: '/projects', name: '项目', note: '工具' },
      lines: ['一'],
    })

    const ja = require_data(site, 'ja', 'home', schema)
    expect(ja.fallback).toBe(true)
    expect(ja.data.card.name).toBe('Projects')
  })

  it('marks base-only data as non-fallback and excludes it from coverage', async () => {
    const { site } = await resolve({
      'prophecy.toml': MULTI,
      'content/en/index.md': '',
      'content/_data/constants.toml': 'year = 2026\n',
      'content/en/_data/home.toml': 'title = "Home"\n',
      'content/ja/_data/home.toml': 'title = "ホーム"\n',
    })

    expect(site).toBeDefined()
    if (!site) return

    const constants = find_data(site, 'ja', 'constants')
    expect(constants?.fallback).toBe(false)
    expect(constants?.data).toEqual({ year: 2026 })

    expect(data_coverage(site)).toEqual([
      { locale: 'ja', translated: 1, total: 1, missing: [] },
      { locale: 'zh-Hans', translated: 0, total: 1, missing: ['home'] },
      { locale: 'zh-Hant', translated: 0, total: 1, missing: ['home'] },
    ])
  })

  it('throws clear errors on missing data or schema mismatch', async () => {
    const { site } = await resolve({
      'prophecy.toml': MINIMAL,
      'content/en/index.md': '',
      'content/en/_data/home.toml': 'org = 123\n',
    })

    expect(site).toBeDefined()
    if (!site) return

    expect(() => require_data(site, 'en', 'missing')).toThrow(
      'Missing data "missing" for locale "en"',
    )
    expect(() => require_data(site, 'en', 'home', schema)).toThrow(
      'Invalid data "home" for locale "en"',
    )
  })
})

describe('data', () => {
  it('validates and transforms data with locale-aware path helpers', async () => {
    const { site } = await resolve({
      'prophecy.toml': MULTI,
      'content/en/index.md': '',
      'content/_data/home.toml': 'target = "projects"\nlink = "/writing"\n',
      'content/en/_data/home.toml': 'label = "Projects"\n',
      'content/ja/_data/home.toml': 'label = "プロジェクト"\n',
    })

    expect(site).toBeDefined()
    if (!site) return

    const home = data(
      'home',
      z.object({ target: z.string(), link: z.string(), label: z.string() }),
      (raw, ctx) => ({
        label: raw.label,
        target_path: ctx.path(raw.target),
        link_href: ctx.href(raw.link),
        external_href: ctx.href('https://github.com/ekesti'),
      }),
    )

    expect(home.from(site, 'en')).toEqual({
      label: 'Projects',
      target_path: '/projects',
      link_href: '/writing',
      external_href: 'https://github.com/ekesti',
    })
    expect(home.from(site, 'ja')).toEqual({
      label: 'プロジェクト',
      target_path: '/ja/projects',
      link_href: '/ja/writing',
      external_href: 'https://github.com/ekesti',
    })
  })

  it('collects co-located data calls and reports missing backing files', async () => {
    const root = await make_site({
      'prophecy.toml': MINIMAL,
      'content/en/index.md': '',
      'content/_data/home.toml': 'title = "Home"\n',
      'src/routes/+page.server.ts': `export const _home = data('home', schema)\nother.data('ignored', schema)`,
      'src/routes/about/+page.server.ts': `export const _about = data('about', schema)`,
    })
    const { site } = await resolve_site(root)

    expect(site).toBeDefined()
    if (!site) return

    const declared = await collect_site_data(root)
    expect(declared).toEqual([
      { key: 'about', file: 'src/routes/about/+page.server.ts' },
      { key: 'home', file: 'src/routes/+page.server.ts' },
    ])
    expect(check_data_refs(site, declared)).toEqual([
      {
        level: 'error',
        file: 'src/routes/about/+page.server.ts',
        path: 'about',
        message:
          'Missing data "about": add content/_data/about.toml or content/en/_data/about.toml',
      },
    ])
  })
})

describe('locale_of and delocalize_path', () => {
  it('detects and strips non-default locale prefixes', async () => {
    const { site } = await resolve({
      'prophecy.toml': MULTI,
      'content/en/index.md': '',
    })

    expect(site).toBeDefined()
    if (!site) return

    expect(locale_of(site.spec, '/')).toBe('en')
    expect(locale_of(site.spec, '/projects')).toBe('en')
    expect(locale_of(site.spec, '/ja')).toBe('ja')
    expect(locale_of(site.spec, '/zh-Hans/projects')).toBe('zh-Hans')

    expect(delocalize_path(site.spec, '/')).toBe('/')
    expect(delocalize_path(site.spec, '/projects')).toBe('/projects')
    expect(delocalize_path(site.spec, '/ja')).toBe('/')
    expect(delocalize_path(site.spec, '/zh-Hans/projects')).toBe(
      '/projects',
    )
  })
})

describe('strings and templates', () => {
  it('interpolates templates and falls back cleanly on missing keys', () => {
    expect(
      format_template('{count} stars on {org}', {
        count: 76,
        org: 'ekesti',
      }),
    ).toBe('76 stars on ekesti')
    expect(format_template('Hello {name}', {})).toBe('Hello {name}')
  })

  it('uses inline defaults and overrides from content/<locale>/_strings.toml', async () => {
    const { site, diagnostics } = await resolve({
      'prophecy.toml': MULTI,
      'content/en/index.md': '',
      'content/_strings.toml': 'brand = "Ekesti"\n',
      'content/zh-Hans/_strings.toml':
        'search = "搜索"\n[stars]\ncount = "{org} 共 {count} 星"\n[view]\ngate = "门"\n',
    })

    expect(diagnostics).toEqual([])
    expect(site).toBeDefined()
    if (!site) return

    const ui = strings({
      brand: 'Default',
      search: 'Search',
      view: {
        gate: 'gate',
        canvas: 'canvas',
      },
    })
    const stars = strings('stars', {
      count: '{count} stars on {org}',
    })

    expect(ui.search()).toBe('Search')
    expect(stars.count({ count: 76, org: 'ekesti' })).toBe(
      '76 stars on ekesti',
    )
    expect(ui.view.gate()).toBe('gate')

    const catalog = extractStrings(site)
    const result = with_runtime(
      {
        i18n: site.spec.i18n,
        get_locale: () => 'zh-Hant',
        resolve_string: (path, locale) =>
          lookup_string(site.spec.i18n, catalog, path, locale),
        get_site: () => site,
      },
      () => ({
        brand: ui.brand(),
        search: ui.search(),
        stars: stars.count({ count: 76, org: 'ekesti' }),
        gate: ui.view.gate(),
        canvas: ui.view.canvas(),
      }),
    )

    expect(result).toEqual({
      brand: 'Ekesti',
      search: '搜索',
      stars: 'ekesti 共 76 星',
      gate: '门',
      canvas: 'canvas',
    })
  })
})

describe('co-located string collector and validator', () => {
  it('extracts co-located strings from svelte and ts files', () => {
    const svelte = `<script lang="ts">
      import { strings } from '@ekesti/prophecy/runtime'
      // co-located strings
      const t = strings('stars', {
        label: 'GitHub Stars',
        count: '{count} {label} on {org}',
        nested: { tip: "It's live" },
      })
      other.strings('ignored', { nope: 'no' })
    </script>
    <p>strings('ignored', { html: 'no' })</p>`

    expect(extract_strings_from_source(svelte, 'src/stars.svelte')).toEqual(
      [
        {
          key: 'stars.label',
          defaultValue: 'GitHub Stars',
          placeholders: [],
          file: 'src/stars.svelte',
        },
        {
          key: 'stars.count',
          defaultValue: '{count} {label} on {org}',
          placeholders: ['count', 'label', 'org'],
          file: 'src/stars.svelte',
        },
        {
          key: 'stars.nested.tip',
          defaultValue: "It's live",
          placeholders: [],
          file: 'src/stars.svelte',
        },
      ],
    )
  })

  it('detects duplicate keys, placeholder mismatches, unused keys, and coverage', async () => {
    const root = await make_site({
      'prophecy.toml': MULTI,
      'content/en/index.md': '',
      'content/ja/_strings.toml':
        '[stars]\ncount = "{wrong} on {org}"\nstale = "old"\n',
      'src/a.svelte': `<script>const t = strings('stars', { label: 'Stars', count: '{count} on {org}' })</script>`,
      'src/b.ts': `export const t = strings('stars', { label: 'Other' })`,
    })
    const { site } = await resolve_site(root)

    expect(site).toBeDefined()
    if (!site) return

    const declared = await collect_site_strings(root)
    const diagnostics = check_strings(site, declared)

    expect(
      diagnostics.map(({ level, file, path, message }) => [
        level,
        file,
        path,
        message,
      ]),
    ).toEqual([
      [
        'error',
        'src/b.ts',
        'stars.label',
        'Duplicate string key "stars.label" (also declared in src/a.svelte)',
      ],
      [
        'error',
        'content/ja/_strings.toml',
        'stars.count',
        'Placeholder mismatch for "stars.count": expected {count}, {org}, got {org}, {wrong}',
      ],
      [
        'warn',
        'content/ja/_strings.toml',
        'stars.stale',
        'Unused string key "stars.stale"',
      ],
    ])

    expect(string_coverage(site, declared)).toEqual([
      {
        locale: 'ja',
        translated: 1,
        total: 4,
        missing: ['doc.languages', 'doc.untranslated', 'stars.label'],
      },
      {
        locale: 'zh-Hans',
        translated: 0,
        total: 4,
        missing: [
          'doc.languages',
          'doc.untranslated',
          'stars.count',
          'stars.label',
        ],
      },
      {
        locale: 'zh-Hant',
        translated: 0,
        total: 4,
        missing: [
          'doc.languages',
          'doc.untranslated',
          'stars.count',
          'stars.label',
        ],
      },
    ])
  })

  it('updates collected virtual:prophecy/strings live on transform (HMR)', async () => {
    const root = await make_site({
      'prophecy.toml': MINIMAL,
      'content/en/index.md': '',
      'src/header.svelte': `<script>const t = strings('header', { search: 'Search' })</script>`,
    })
    const plugin = prophecy({ root })
    const resolved_id = plugin.resolveId(VIRTUAL_STRINGS_ID)

    expect(resolved_id).toBeDefined()
    await plugin.buildStart()

    const before = await plugin.load(resolved_id!)
    expect(before).toContain('"Search"')

    plugin.transform(
      `<script>const t = strings('header', { search: 'Find' })</script>`,
      `${root}/src/header.svelte`,
    )
    const after = await plugin.load(resolved_id!)
    expect(after).toContain('"Find"')
    expect(after).not.toContain('"Search"')
  })
})

describe('serializeSite', () => {
  it('round-trips Maps and Dates without filesystem reads', async () => {
    const { site } = await resolve({
      'prophecy.toml': MINIMAL,
      'content/en/index.md':
        '+++\ntitle = "Home"\ndate = 2026-06-01\n+++\n',
      'content/_data/home.toml': 'org = "ekesti"\n',
      'content/en/_data/home.toml': 'title = "Ekesti"\n',
    })

    expect(site).toBeDefined()
    if (!site) return

    const code = serializeSite(site)
    const module_url = `data:text/javascript;base64,${Buffer.from(code).toString('base64')}`
    const loaded = (await import(module_url)) as { site: typeof site }

    expect(
      loaded.site.entries.get('en')?.get('')?.frontmatter.date,
    ).toBeInstanceOf(Date)
    expect(find_data(loaded.site, 'en', 'home')?.data).toEqual({
      org: 'ekesti',
      title: 'Ekesti',
    })
  })
})

import { describe, expect, test } from 'bun:test'

import { index_data } from '#src/data/read.ts'
import { discovery_paths } from '#src/paths.ts'
import type { Entry, Site } from '#src/resolve.ts'
import { load_site } from '#src/resolve.ts'
import {
  append_vary_accept,
  build_markdown_pages,
  is_negotiable_markdown_path,
  negotiate_markdown_response,
  prefers_markdown,
  render_entry_markdown,
  render_llms_full_txt,
  render_llms_txt,
  render_robots_txt,
  render_rss_feed,
  render_sitemap_xml,
} from '#src/seo-routes.ts'
import { frontmatter_schema, spec_schema } from '#src/spec/schema.ts'
import type { Spec } from '#src/spec/schema.ts'

import { make_site as make_temp_site } from './site.ts'

function make_spec(overrides: Record<string, unknown> = {}): Spec {
  const site_overrides = overrides.site as
    | Record<string, unknown>
    | undefined
  const raw = spec_schema.parse({
    prophecy: 1,
    site: {
      id: 'acme',
      origin: 'https://docs.example.com',
      title: 'Acme & Co',
      description: 'Docs for <Acme>',
      ...site_overrides,
    },
    i18n: {
      default: 'en',
      locales: ['en', 'zh-Hans'],
      ...(overrides.i18n as Record<string, unknown> | undefined),
    },
    collections: {
      guides: { preset: 'docs', title: 'Guides' },
    },
    ...(overrides.seo ? { seo: overrides.seo } : {}),
  })

  return {
    ...raw,
    i18n: {
      ...raw.i18n,
      locales: raw.i18n.locales ?? [raw.i18n.default],
    },
    collections: raw.collections,
  }
}

function make_entry(
  locale: string,
  slug: string,
  fm: Record<string, unknown> = {},
  collection?: string,
): Entry {
  return {
    locale,
    key: slug || 'index',
    slug,
    file: `content/${locale}/${slug || 'index'}.md`,
    absolute: `/tmp/${locale}/${slug || 'index'}.md`,
    collection,
    frontmatter: frontmatter_schema.parse(fm),
  }
}

function make_site(spec: Spec, list: readonly Entry[]): Site {
  const entries = new Map<string, Map<string, Entry>>()

  for (const locale of spec.i18n.locales) {
    entries.set(locale, new Map())
  }
  for (const entry of list) {
    entries.get(entry.locale)?.set(entry.slug, entry)
  }

  return {
    root: '/tmp',
    spec,
    entries,
    collections: [
      {
        id: 'guides',
        spec: { preset: 'docs', title: 'Guides' },
        tree: {
          name: 'guides',
          slug: 'guides',
          children: [
            {
              name: 'intro',
              slug: 'guides/intro',
              key: 'guides/intro',
              children: [],
            },
          ],
        },
      },
    ],
    data: index_data(spec.i18n.locales, []),
    assets: new Map(),
  }
}

describe('seo-routes', () => {
  test('render_sitemap_xml includes hreflang + x-default and excludes draft/noindex', () => {
    const spec = make_spec()
    const home = make_entry('en', '', { title: 'Home' })
    const en_intro = make_entry(
      'en',
      'guides/intro',
      {
        title: 'Intro',
        date: new Date('2026-01-01T00:00:00Z'),
        updated: new Date('2026-02-03T00:00:00Z'),
      },
      'guides',
    )
    const zh_intro = make_entry(
      'zh-Hans',
      'guides/intro',
      { title: '简介' },
      'guides',
    )
    const draft = make_entry('en', 'draft-page', { draft: true })
    const hidden = make_entry('en', 'hidden-page', { noindex: true })
    const site = make_site(spec, [home, en_intro, zh_intro, draft, hidden])

    const xml = render_sitemap_xml(site)

    expect(xml).toBeDefined()
    expect(xml).toContain(
      '<loc>https://docs.example.com/guides/intro</loc>',
    )
    expect(xml).toContain('<lastmod>2026-02-03</lastmod>')
    expect(xml).toContain(
      'hreflang="zh-Hans" href="https://docs.example.com/zh-Hans/guides/intro"',
    )
    expect(xml).toContain(
      'hreflang="x-default" href="https://docs.example.com/guides/intro"',
    )
    expect(xml).not.toContain('draft-page')
    expect(xml).not.toContain('hidden-page')
    expect(
      render_sitemap_xml(
        make_site(make_spec({ site: { origin: undefined } }), [home]),
      ),
    ).toBeUndefined()
  })

  test('render_robots_txt emits allow policy and conditional sitemap', () => {
    const site = make_site(make_spec(), [])
    const no_origin = make_site(
      make_spec({ site: { origin: undefined } }),
      [],
    )

    expect(render_robots_txt(site)).toBe(
      'User-agent: *\nAllow: /\n\nSitemap: https://docs.example.com/sitemap.xml\n',
    )
    expect(render_robots_txt(no_origin)).toBe('User-agent: *\nAllow: /\n')
    expect(
      render_robots_txt(
        make_site(make_spec({ seo: { robots: false } }), []),
      ),
    ).toBeUndefined()
  })

  test('render_entry_markdown strips TOML frontmatter and preserves fences', () => {
    const site = make_site(make_spec(), [])
    const entry = make_entry('en', 'guides/intro', {
      title: 'Intro',
      description: 'Quick start',
    })
    const raw = [
      '+++',
      'title = "Intro"',
      '+++',
      '',
      '```toml',
      '+++',
      '```',
      '',
      'Hello world.',
    ].join('\n')

    const md = render_entry_markdown(site, entry, raw)

    expect(md).not.toContain('title = "Intro"')
    expect(md).toContain('# Intro')
    expect(md).toContain('> Quick start')
    expect(md).toContain('Source: https://docs.example.com/guides/intro')
    expect(md).toContain('```toml\n+++\n```')
  })

  test('render_llms_txt and render_llms_full_txt follow collection order', async () => {
    const spec = make_spec()
    const intro = make_entry(
      'en',
      'guides/intro',
      { title: 'Intro', description: 'First steps' },
      'guides',
    )
    const zh_intro = make_entry(
      'zh-Hans',
      'guides/intro',
      { title: '简介' },
      'guides',
    )
    const site = make_site(spec, [intro, zh_intro])

    const txt = render_llms_txt(site)
    const full = await render_llms_full_txt(site, async () =>
      ['+++', 'title = "Intro"', '+++', '', 'Body text.'].join('\n'),
    )

    expect(txt).toContain('# Acme & Co')
    expect(txt).toContain('## Guides')
    expect(txt).toContain(
      '- [Intro](https://docs.example.com/guides/intro.md): First steps',
    )
    expect(txt).toContain('## Translations')
    expect(txt).toContain(
      '- [zh-Hans](https://docs.example.com/zh-Hans): 1 pages',
    )
    expect(full).toContain('Source: https://docs.example.com/guides/intro')
    expect(full).toContain('Body text.')
  })

  test('render_rss_feed escapes XML and sorts newest first', () => {
    const spec = make_spec({ seo: { rss: true } })
    const older = make_entry('en', 'old', {
      title: 'Old <Post>',
      date: new Date('2025-01-01T00:00:00Z'),
    })
    const newer = make_entry('en', 'new', {
      title: 'New & Better',
      description: 'Notes',
      date: new Date('2026-06-01T00:00:00Z'),
    })
    const site = make_site(spec, [older, newer])
    const xml = render_rss_feed(site)

    expect(xml).toBeDefined()
    expect(xml).toContain('Acme &amp; Co')
    expect(xml).toContain('Docs for &lt;Acme&gt;')
    expect(xml).toContain('New &amp; Better')
    expect(xml).toContain('Old &lt;Post&gt;')
    expect((xml ?? '').indexOf('New &amp; Better')).toBeLessThan(
      (xml ?? '').indexOf('Old &lt;Post&gt;'),
    )
  })

  test('discovery_paths respects origin and seo feature flags', () => {
    const intro = make_entry('en', 'guides/intro', { title: 'Intro' })
    const hidden = make_entry('en', 'hidden', { noindex: true })
    const with_origin = make_site(make_spec({ seo: { rss: true } }), [
      intro,
      hidden,
    ])
    const no_origin = make_site(
      make_spec({ site: { origin: undefined }, seo: { rss: true } }),
      [intro, hidden],
    )

    expect(discovery_paths(with_origin)).toEqual([
      '/sitemap.xml',
      '/robots.txt',
      '/llms.txt',
      '/llms-full.txt',
      '/feed.xml',
      '/guides/intro.md',
    ])
    expect(discovery_paths(no_origin)).toEqual([
      '/robots.txt',
      '/llms.txt',
      '/llms-full.txt',
      '/guides/intro.md',
    ])
  })

  test('localizes llms.txt headings for non-English default locales', () => {
    const ja_spec = make_spec({
      i18n: { default: 'ja', locales: ['ja', 'en'] },
    })
    const ja_home = make_entry('ja', '', { title: 'ホーム' })
    const en_home = make_entry('en', '', { title: 'Home' })
    const ja_site = make_site(ja_spec, [ja_home, en_home])
    const txt = render_llms_txt(ja_site)

    expect(txt).toContain('ドキュメント全文 (llms-full.txt)')
    expect(txt).toContain('## ページ')
    expect(txt).toContain('## 翻訳')
    expect(txt).toContain('1 ページ')
    expect(txt).not.toContain('Full documentation')
  })

  test('prefers_markdown and negotiate_markdown_response handle Accept negotiation', async () => {
    expect(prefers_markdown('text/markdown')).toBe(true)
    expect(prefers_markdown('text/markdown, text/html;q=0.9')).toBe(true)
    expect(prefers_markdown('text/html, text/markdown;q=0.5')).toBe(false)
    expect(
      prefers_markdown('text/html,application/xhtml+xml,*/*;q=0.8'),
    ).toBe(false)
    expect(prefers_markdown(null)).toBe(false)

    const root = await make_temp_site({
      'prophecy.toml':
        'prophecy = 1\n[site]\nid = "md"\ntitle = "MD"\norigin = "https://md.example.com"\n',
      'content/index.md':
        '+++\ntitle = "Welcome"\n+++\nHello **Markdown**.\n',
    })
    const site = await load_site(root)
    const res = await negotiate_markdown_response(
      site,
      new Request('https://md.example.com/', {
        headers: { accept: 'text/markdown, text/html;q=0.8' },
      }),
    )

    expect(res).toBeDefined()
    expect(res?.headers.get('content-type')).toBe(
      'text/markdown; charset=utf-8',
    )
    expect(res?.headers.get('vary')).toBe('Accept')
    expect(await res?.text()).toContain('Hello **Markdown**.')

    const html_req = await negotiate_markdown_response(
      site,
      new Request('https://md.example.com/', {
        headers: { accept: 'text/html' },
      }),
    )

    expect(html_req).toBeUndefined()
  })

  test('serves preprocessed in-memory markdownPages with non-fallback locale matching and Vary: Accept', async () => {
    const root = await make_temp_site({
      'prophecy.toml': `prophecy = 1
[site]
id = "md"
title = "MD"
origin = "https://md.example.com"
[i18n]
default = "en"
locales = ["en", "ja"]
[vars]
ver = "0.2.0"
`,
      'content/_partials/note.md': 'Included partial for {{ver}}.\n',
      'content/en/guide.md': `+++
title = "Guide"
+++

::include{src="_partials/note.md"}
::

Version {{ver}} and \`{{ver}}\`.
`,
    })
    const site = await load_site(root)
    const pages = await build_markdown_pages(site)

    // Preprocessed vars + includes are expanded in the pre-rendered map,
    // while inline code stays intact.
    const res = await negotiate_markdown_response(
      site,
      new Request('https://md.example.com/guide', {
        headers: { accept: 'text/markdown' },
      }),
      { markdownPages: pages },
    )
    const body = await res?.text()

    expect(body).toContain('Included partial for 0.2.0.')
    expect(body).toContain('Version 0.2.0 and `{{ver}}`.')
    expect(res?.headers.get('vary')).toBe('Accept')

    // Missing locale translation does NOT fall back (matches [...path].md/+server.ts).
    const ja_res = await negotiate_markdown_response(
      site,
      new Request('https://md.example.com/ja/guide', {
        headers: { accept: 'text/markdown' },
      }),
      { markdownPages: pages },
    )

    expect(ja_res).toBeUndefined()
    expect(is_negotiable_markdown_path(site, '/guide')).toBe(true)
    expect(is_negotiable_markdown_path(site, '/ja/guide')).toBe(false)

    // Vary: Accept helper preserves existing Vary headers without duplication.
    const plain = append_vary_accept(new Response('<html/>'))

    expect(plain.headers.get('vary')).toBe('Accept')
    const merged = append_vary_accept(
      new Response('<html/>', { headers: { vary: 'Cookie' } }),
    )

    expect(merged.headers.get('vary')).toBe('Cookie, Accept')
    const already = append_vary_accept(
      new Response('<html/>', { headers: { vary: 'Cookie, accept' } }),
    )

    expect(already.headers.get('vary')).toBe('Cookie, accept')
  })
})

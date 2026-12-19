import { describe, expect, test } from 'bun:test'

import { index_data } from '#src/data/read.ts'
import { discovery_paths } from '#src/paths.ts'
import type { Entry, Site } from '#src/resolve.ts'
import {
  render_entry_markdown,
  render_llms_full_txt,
  render_llms_txt,
  render_robots_txt,
  render_rss_feed,
  render_sitemap_xml,
} from '#src/seo-routes.ts'
import { frontmatter_schema, spec_schema } from '#src/spec/schema.ts'
import type { Spec } from '#src/spec/schema.ts'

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
})

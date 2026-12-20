import { describe, expect, test } from 'bun:test'
import { readFile } from 'node:fs/promises'

import { index_data } from '#src/data/read.ts'
import type { Entry, Site } from '#src/resolve.ts'
import {
  absolute_url,
  build_page_seo,
  entry_markdown_path,
  normalize_og_locale,
  resolve_icons,
  serialize_json_ld,
} from '#src/seo.ts'
import { frontmatter_schema, spec_schema } from '#src/spec/schema.ts'
import type { Spec } from '#src/spec/schema.ts'

function make_spec(overrides: Record<string, unknown> = {}): Spec {
  const { site, i18n, ...rest } = overrides
  const raw = spec_schema.parse({
    ...rest,
    prophecy: 1,
    site: {
      id: 'acme',
      origin: 'https://docs.example.com/',
      title: 'Acme Docs',
      description: 'Documentation for Acme',
      icon: { light: '/light.svg', dark: '/dark.svg' },
      twitter: '@acme',
      ...(site as Record<string, unknown> | undefined),
    },
    i18n: {
      default: 'en',
      locales: ['en', 'zh-Hans'],
      ...(i18n as Record<string, unknown> | undefined),
    },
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
): Entry {
  return {
    locale,
    key: slug || 'index',
    slug,
    file: `content/${locale}/${slug || 'index'}.md`,
    absolute: `/tmp/${locale}/${slug || 'index'}.md`,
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
    collections: [],
    data: index_data(spec.i18n.locales, []),
    assets: new Map(),
  }
}

describe('seo helpers', () => {
  test('absolute_url joins cleanly and keeps relative path without origin', () => {
    expect(absolute_url('https://docs.example.com/', '/guides')).toBe(
      'https://docs.example.com/guides',
    )
    expect(absolute_url('https://docs.example.com', 'guides')).toBe(
      'https://docs.example.com/guides',
    )
    expect(absolute_url(undefined, '/guides')).toBe('/guides')
    expect(
      absolute_url('https://docs.example.com', 'https://other.test/og.png'),
    ).toBe('https://other.test/og.png')
  })

  test('entry_markdown_path maps root and nested localized routes', () => {
    const i18n = { default: 'en', locales: ['en', 'zh-Hans'], fallback: {} }

    expect(entry_markdown_path(i18n, 'en', '')).toBe('/index.md')
    expect(entry_markdown_path(i18n, 'en', 'guides')).toBe('/guides.md')
    expect(entry_markdown_path(i18n, 'en', 'guides/authoring')).toBe(
      '/guides/authoring.md',
    )
    expect(entry_markdown_path(i18n, 'zh-Hans', '')).toBe(
      '/zh-Hans/index.md',
    )
    expect(entry_markdown_path(i18n, 'zh-Hans', 'guides')).toBe(
      '/zh-Hans/guides.md',
    )
  })

  test('resolve_icons returns empty list when no icon or brand favicon is configured', () => {
    expect(resolve_icons(undefined)).toEqual([])
  })

  test('resolve_icons infers mime type for data URI favicons', () => {
    const uri = 'data:image/svg+xml,%3Csvg%3E%3C/svg%3E'

    expect(resolve_icons(uri)).toEqual([
      { href: uri, type: 'image/svg+xml' },
    ])
  })

  test('resolve_icons handles string, light/dark, and svg icons', () => {
    expect(resolve_icons('/favicon.ico')).toEqual([
      { href: '/favicon.ico', type: 'image/x-icon' },
    ])
    expect(resolve_icons({ svg: '/mark.svg', tint: 'accent' })).toEqual([
      { href: '/mark.svg', type: 'image/svg+xml' },
    ])
    expect(resolve_icons({ light: '/l.svg', dark: '/d.png' })).toEqual([
      {
        href: '/l.svg',
        media: '(prefers-color-scheme: light)',
        type: 'image/svg+xml',
      },
      {
        href: '/d.png',
        media: '(prefers-color-scheme: dark)',
        type: 'image/png',
      },
    ])
  })

  test('normalize_og_locale converts hyphens to underscores', () => {
    expect(normalize_og_locale('en')).toBe('en')
    expect(normalize_og_locale('zh-Hans')).toBe('zh_Hans')
    expect(normalize_og_locale('en-US')).toBe('en_US')
  })

  test('serialize_json_ld escapes script-breaking and line-separator chars', () => {
    const out = serialize_json_ld({
      name: '</script><script>alert("x")&a\u2028b\u2029c',
    })

    expect(out).not.toContain('</script>')
    expect(out).toContain('\\u003c/script\\u003e')
    expect(out).toContain('\\u0026')
    expect(out).toContain('\\u2028')
    expect(out).toContain('\\u2029')
  })
})

describe('build_page_seo', () => {
  test('builds canonical, hreflang + x-default, OG, Twitter, and JSON-LD', () => {
    const spec = make_spec({
      repo: { url: 'https://github.com/acme/docs' },
      seo: { rss: true },
    })
    const en = make_entry('en', 'guides', {
      title: 'Guides',
      description: 'Start here',
      date: new Date('2026-01-01T00:00:00Z'),
      updated: new Date('2026-02-01T00:00:00Z'),
      author: 'Ada',
      image: '/og/guides.png',
    })
    const zh = make_entry('zh-Hans', 'guides', { title: '指南' })
    const site = make_site(spec, [en, zh])
    const seo = build_page_seo(site, en, {
      locale: 'en',
      isDocs: true,
      breadcrumbs: [
        { title: 'Home', href: '/' },
        { title: 'Guides', href: '/guides' },
      ],
    })

    expect(seo.title).toBe('Guides · Acme Docs')
    expect(seo.canonical).toBe('https://docs.example.com/guides')
    expect(seo.robots).toBeUndefined()
    expect(seo.markdownHref).toBe('https://docs.example.com/guides.md')
    expect(seo.rssHref).toBe('https://docs.example.com/feed.xml')
    expect(seo.alternates).toEqual([
      { hreflang: 'en', href: 'https://docs.example.com/guides' },
      {
        hreflang: 'zh-Hans',
        href: 'https://docs.example.com/zh-Hans/guides',
      },
      { hreflang: 'x-default', href: 'https://docs.example.com/guides' },
    ])
    expect(seo.openGraph.type).toBe('article')
    expect(seo.openGraph.alternateLocales).toEqual(['zh_Hans'])
    expect(seo.openGraph.image).toBe(
      'https://docs.example.com/og/guides.png',
    )
    expect(seo.twitter.card).toBe('summary_large_image')
    expect(seo.twitter.site).toBe('@acme')
    expect(seo.article?.author).toBe('Ada')
    expect(seo.generator).toBe('Prophecy')

    const graph = (seo.jsonLd?.['@graph'] ?? []) as { '@type': string }[]

    expect(graph.map((node) => node['@type'])).toEqual([
      'WebSite',
      'TechArticle',
      'SoftwareSourceCode',
      'BreadcrumbList',
    ])
    expect(JSON.stringify(seo.jsonLd)).not.toContain('SearchAction')
  })

  test('marks fallback pages noindex, follow and canonicalizes to source locale', () => {
    const spec = make_spec()
    const en = make_entry('en', 'guides', { title: 'Guides' })
    const site = make_site(spec, [en])
    const seo = build_page_seo(site, en, {
      locale: 'zh-Hans',
      fallback: true,
    })

    expect(seo.robots).toBe('noindex, follow')
    expect(seo.canonical).toBe('https://docs.example.com/guides')
    expect(seo.markdownHref).toBe('https://docs.example.com/guides.md')
  })

  test('marks draft noindex, nofollow and hides markdown twin for noindex entries', () => {
    const spec = make_spec({ site: { origin: undefined } })
    const draft = make_entry('en', 'secret', {
      title: 'Secret',
      draft: true,
    })
    const hidden = make_entry('en', 'hidden', {
      title: 'Hidden',
      noindex: true,
    })
    const site = make_site(spec, [draft, hidden])

    const draft_seo = build_page_seo(site, draft, { locale: 'en' })
    const hidden_seo = build_page_seo(site, hidden, { locale: 'en' })

    expect(draft_seo.robots).toBe('noindex, nofollow')
    expect(draft_seo.markdownHref).toBeUndefined()
    expect(hidden_seo.robots).toBe('noindex, follow')
    expect(hidden_seo.markdownHref).toBeUndefined()
    expect(hidden_seo.canonical).toBe('/hidden')
    expect(hidden_seo.rssHref).toBeUndefined()
  })

  test('emits root-relative markdownPath alongside canonical markdownHref and colorScheme from theme.scheme', () => {
    const auto_spec = make_spec()
    const dark_spec = make_spec({ theme: { scheme: 'dark' } })
    const entry = make_entry('en', 'guides/intro', { title: 'Intro' })
    const auto_seo = build_page_seo(make_site(auto_spec, [entry]), entry, {
      locale: 'en',
    })
    const dark_seo = build_page_seo(make_site(dark_spec, [entry]), entry, {
      locale: 'en',
    })

    expect(auto_seo.markdownPath).toBe('/guides/intro.md')
    expect(auto_seo.markdownHref).toBe(
      'https://docs.example.com/guides/intro.md',
    )
    expect(auto_seo.colorScheme).toBe('light dark')
    expect(dark_seo.colorScheme).toBe('dark')
  })

  test('app.html does not hardcode a duplicate color-scheme meta tag', async () => {
    const html = await readFile(
      new URL('../app/app.html', import.meta.url),
      'utf8',
    )

    expect(html).not.toMatch(/<meta\b[^>]*name=["']color-scheme["']/i)
  })
})

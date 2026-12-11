import { describe, expect, it } from 'bun:test'

import { slug_of } from '#src/content/entry.ts'
import { find_entry, resolve_site } from '#src/resolve.ts'
import type { Site } from '#src/resolve.ts'
import { make_site, messages, MINIMAL, MULTI } from '#test/site.ts'

function slugs(site: Site | undefined, locale: string): string[] {
  return [...(site?.entries.get(locale)?.keys() ?? [])].toSorted()
}

async function resolve(files: Record<string, string>, drafts = false) {
  return resolve_site(await make_site(files), { drafts })
}

describe('slug_of', () => {
  it.each([
    ['guide/02-basics/01-sheets', 'guide/basics/sheets'],
    ['guide/index', 'guide'],
    ['01-guide/index', 'guide'],
    ['index', ''],
    ['about', 'about'],
    ['2026-recap', '2026-recap'],
  ])('%s becomes "%s"', (key, slug) => {
    expect(slug_of(key)).toBe(slug)
  })
})

describe('content folder', () => {
  it('requires a content folder', async () => {
    const { diagnostics } = await resolve({ 'prophecy.toml': MINIMAL })

    expect(messages(diagnostics)).toEqual(['No content folder'])
  })

  it('requires the default locale folder', async () => {
    const { diagnostics } = await resolve({
      'prophecy.toml': MULTI,
      'content/ja/index.md': '',
    })

    expect(messages(diagnostics)).toEqual([
      'The default locale needs a folder: content/en',
    ])
  })

  it('reports files and folders outside the locales', async () => {
    const { diagnostics } = await resolve({
      'prophecy.toml': MULTI,
      'content/en/index.md': '',
      'content/readme.md': '',
      'content/fr/index.md': '',
      'content/zh-hans/index.md': '',
      'content/guide.toml': 'preset = "docs"\n',
    })

    expect(diagnostics.map(({ file, message }) => [file, message])).toEqual(
      [
        ['content/fr', '"fr" is not a configured locale'],
        ['content/readme.md', 'Content must live in a locale folder'],
        ['content/zh-hans', 'Rename to "zh-Hans" to match i18n.locales'],
      ],
    )
  })
})

describe('entries', () => {
  it('indexes entries by locale and slug', async () => {
    const { site, diagnostics } = await resolve({
      'prophecy.toml': MINIMAL,
      'content/en/index.md': '+++\ntitle = "Home"\n+++\n',
      'content/en/01-about.md': '# About',
    })

    expect(diagnostics).toEqual([])
    expect(slugs(site, 'en')).toEqual(['', 'about'])
    expect(
      site && find_entry(site, 'en', '')?.entry.frontmatter.title,
    ).toBe('Home')
  })

  it('reports two files with the same URL', async () => {
    const { diagnostics } = await resolve({
      'prophecy.toml': MINIMAL,
      'content/en/01-install.md': '',
      'content/en/install.md': '',
    })

    expect(diagnostics).toMatchObject([
      {
        file: 'content/en/install.md',
        message: 'Same URL as content/en/01-install.md; rename one of them',
      },
    ])
  })

  it('leaves drafts out unless asked', async () => {
    const files = {
      'prophecy.toml': MINIMAL,
      'content/en/index.md': '',
      'content/en/soon.md': '+++\ndraft = true\n+++\n',
    }
    const without = await resolve(files)
    const with_drafts = await resolve(files, true)

    expect(slugs(without.site, 'en')).not.toContain('soon')
    expect(slugs(with_drafts.site, 'en')).toContain('soon')
  })

  it('reports malformed and mistyped frontmatter', async () => {
    const { diagnostics } = await resolve({
      'prophecy.toml': MINIMAL,
      'content/en/broken.md': '+++\ntitle = "Open\n+++\n',
      'content/en/typed.md': '+++\ndraft = "yes"\n+++\n',
      'content/en/yaml.md': '---\ntitle: Old\n---\n',
    })

    expect(diagnostics.map(({ level, file }) => [level, file])).toEqual([
      ['error', 'content/en/broken.md'],
      ['error', 'content/en/typed.md'],
      ['warn', 'content/en/yaml.md'],
    ])
    expect(diagnostics[1]?.path).toBe('draft')
  })
})

describe('cross-locale identity', () => {
  const base = {
    'prophecy.toml': MULTI,
    'content/en/guide/01-install.md': '',
  }

  it('accepts translations with the same name', async () => {
    const { diagnostics } = await resolve({
      ...base,
      'content/ja/guide/01-install.md': '',
    })

    expect(diagnostics).toEqual([])
  })

  it('reports a translation whose prefix differs', async () => {
    const { diagnostics } = await resolve({
      ...base,
      'content/ja/guide/02-install.md': '',
    })

    expect(diagnostics).toMatchObject([
      {
        file: 'content/ja/guide/02-install.md',
        message:
          'Prefix differs from content/en/guide/01-install.md; file names must match across locales',
      },
    ])
  })

  it('reports a translation without an original', async () => {
    const { diagnostics } = await resolve({
      ...base,
      'content/ja/guide/01-setup.md': '',
    })

    expect(messages(diagnostics)).toEqual([
      "No counterpart in content/en; translations reuse the default locale's file names",
    ])
  })

  it('checks drafts too, so a draft original still counts', async () => {
    const { diagnostics } = await resolve({
      'prophecy.toml': MULTI,
      'content/en/soon.md': '+++\ndraft = true\n+++\n',
      'content/ja/soon.md': '',
    })

    expect(diagnostics).toEqual([])
  })
})

import { describe, expect, it } from 'bun:test'

import { slug_of } from '#src/content/entry.ts'
import { extract_h1_title } from '#src/content/frontmatter.ts'
import { find_entry, resolve_site } from '#src/resolve.ts'
import type { Site } from '#src/resolve.ts'

import { make_site, messages, MINIMAL, MULTI } from './site.ts'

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
    ['guide/README', 'guide'],
    ['guide/readme', 'guide'],
    ['01-guide/index', 'guide'],
    ['01-guide/README', 'guide'],
    ['index', ''],
    ['README', ''],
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

describe('H1 title fallback', () => {
  it('extracts clean H1 titles and skips fenced code blocks', () => {
    expect(
      extract_h1_title(
        '```sh\n# not a heading\n```\n\n[Bread](../README.md)\n\n# CLI Reference (`etch`)\n',
      ),
    ).toBe('CLI Reference (etch)')
    expect(
      extract_h1_title('+++\n# toml comment\n+++\n# **Bold** & `code`\n'),
    ).toBe('Bold & code')
  })

  it('populates missing frontmatter title from the first H1', async () => {
    const { site, diagnostics } = await resolve({
      'prophecy.toml': MINIMAL,
      'content/en/README.md': '# Welcome to `Etch`\n\nIntro paragraph.\n',
      'content/en/explicit.md':
        '+++\ntitle = "Explicit"\n+++\n\n# Ignored H1\n',
    })

    expect(diagnostics).toEqual([])
    expect(
      site && find_entry(site, 'en', '')?.entry.frontmatter.title,
    ).toBe('Welcome to Etch')
    expect(
      site && find_entry(site, 'en', 'explicit')?.entry.frontmatter.title,
    ).toBe('Explicit')
  })
})

describe('mounted collection source', () => {
  it('mounts an external markdown folder without copying into content/en', async () => {
    const external = await make_site({
      'README.md': '# Etch Docs\n',
      'getting-started/README.md': '# Getting Started\n',
      'getting-started/quickstart.md': '# Quickstart\n',
      '.DS_Store': 'ignored',
      '_drafts/secret.md': '# Ignored\n',
    })
    const { site, diagnostics } = await resolve({
      'prophecy.toml': MINIMAL,
      'content/docs.toml': `preset = "docs"\ntitle = "Docs"\nsource = ${JSON.stringify(external)}\n`,
    })

    expect(diagnostics).toEqual([])
    expect(slugs(site, 'en')).toEqual([
      'docs',
      'docs/getting-started',
      'docs/getting-started/quickstart',
    ])
    expect(
      site && find_entry(site, 'en', 'docs')?.entry.frontmatter.title,
    ).toBe('Etch Docs')
    expect(
      site &&
        find_entry(site, 'en', 'docs/getting-started/quickstart')?.entry
          .file,
    ).toBe('getting-started/quickstart.md')
  })

  it('reports a missing source directory', async () => {
    const { diagnostics } = await resolve({
      'prophecy.toml': MINIMAL,
      'content/docs.toml': 'preset = "docs"\nsource = "./does-not-exist"\n',
    })

    expect(diagnostics).toMatchObject([
      {
        level: 'error',
        file: 'content/docs.toml',
        path: 'source',
        message: 'Source directory not found: "./does-not-exist"',
      },
    ])
  })
})

describe('progressive layout, universal _ convention, auto-collections, and assets', () => {
  it('supports flat single-locale layout without content/en/ while ignoring _ infrastructure', async () => {
    const { site, diagnostics } = await resolve({
      'prophecy.toml': `${MINIMAL}preset = "docs"\n`,
      'content/index.md': '# Welcome\n',
      'content/guides/01-intro.md': '# Intro\n',
      'content/guides/arch.svg': '<svg></svg>',
      'content/api/core.md': '# Core API\n',
      'content/_theme.css': ':root { --p-accent: #2563eb; }\n',
      'content/_partials/note.md': 'Shared partial\n',
      'content/_assets/banner.svg': '<svg></svg>',
      'content/_draft.md': '# Ignored\n',
    })

    expect(diagnostics).toEqual([])
    expect(slugs(site, 'en')).toEqual(['', 'api/core', 'guides/intro'])
    expect(site).toBeDefined()
    if (!site) return
    expect(site.collections.map(({ id }) => id)).toEqual(['api', 'guides'])
    expect(site.spec.collections.guides?.preset).toBe('docs')
    expect(site.assets.has('/guides/arch.svg')).toBe(true)
    expect(site.assets.has('/_assets/banner.svg')).toBe(true)
  })

  it('ignores _ infrastructure files and folders in strict multi-locale mode', async () => {
    const { site, diagnostics } = await resolve({
      'prophecy.toml': MULTI,
      'content/en/index.md': '# Home\n',
      'content/en/guides/diagram.png': 'png',
      'content/ja/guides/diagram.png': 'png-ja',
      'content/_theme.css': ':root {}\n',
      'content/_partials/tip.md': 'Tip\n',
      'content/_assets/logo.svg': '<svg></svg>',
    })

    expect(diagnostics).toEqual([])
    expect([...(site?.assets.keys() ?? [])]).toEqual([
      '/_assets/logo.svg',
      '/guides/diagram.png',
      '/ja/guides/diagram.png',
    ])
  })

  it('populates entry.lastUpdated from git history when last_updated = true', async () => {
    const root = await make_site({
      'prophecy.toml': MINIMAL,
      'content/guides.toml': 'preset = "docs"\nlast_updated = true\n',
      'content/guides/intro.md': '# Intro\n',
      'content/guides/explicit.md':
        '+++\ntitle = "Explicit"\nupdated = 2025-05-01T00:00:00Z\n+++\n',
    })

    const run_git = (args: string[]) =>
      Bun.spawnSync(['git', ...args], {
        cwd: root,
        env: {
          ...process.env,
          GIT_AUTHOR_NAME: 'Test',
          GIT_AUTHOR_EMAIL: 'test@example.com',
          GIT_COMMITTER_NAME: 'Test',
          GIT_COMMITTER_EMAIL: 'test@example.com',
          GIT_AUTHOR_DATE: '2026-03-15T12:00:00Z',
          GIT_COMMITTER_DATE: '2026-03-15T12:00:00Z',
        },
      })

    run_git(['init'])
    run_git(['add', '.'])
    run_git(['commit', '-m', 'init'])

    const { site, diagnostics } = await resolve_site(root)

    expect(diagnostics).toEqual([])
    if (!site) throw new Error('expected site')
    const intro = find_entry(site, 'en', 'guides/intro')
    const explicit = find_entry(site, 'en', 'guides/explicit')

    expect(intro?.entry.lastUpdated).toEqual(
      new Date('2026-03-15T12:00:00Z'),
    )
    expect(explicit?.entry.lastUpdated).toEqual(
      new Date('2025-05-01T00:00:00Z'),
    )
  })
})

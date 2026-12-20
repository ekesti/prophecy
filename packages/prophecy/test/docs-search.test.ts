import { describe, expect, it } from 'bun:test'
import { fileURLToPath } from 'node:url'

import {
  create_search_index,
  damerau_levenshtein,
  search_docs,
} from '#src/docs/search-client.ts'
import { build_search_index } from '#src/docs/search.ts'
import { docsStrings } from '#src/docs/strings.ts'
import { load_site } from '#src/resolve.ts'
import { collect_site_strings } from '#src/strings/collect.ts'
import {
  prophecy,
  VIRTUAL_COMPONENTS_ID,
  VIRTUAL_SEARCH_ID,
  VIRTUAL_SEARCH_PREFIX,
} from '#src/vite.ts'

import { make_site, MINIMAL } from './site.ts'

const DOCS_SITE_FILES: Record<string, string> = {
  'prophecy.toml': `prophecy = 1

[site]
id = "etch"
title = "Etch"

[i18n]
locales = ["en", "ja"]
default = "en"
`,
  'content/guides.toml': 'preset = "docs"\ntitle = "Guides"\n',
  'content/hidden.toml':
    'preset = "docs"\ntitle = "Hidden"\nsearch = false\n',
  'content/en/guides/README.md': '# Etch Guides\n\nOverview of Etch.\n',
  'content/en/guides/quickstart.md': `# Quickstart

Build native apps quickly.

## Shader Pipeline

Write WGSL shaders with AOT compilation.

\`\`\`wgsl
// FENCE_BOILERPLATE_SHOULD_NOT_BE_INDEXED
@vertex fn main() {}
\`\`\`

### Hot Reload

Live mode reloads styles immediately.
`,
  'content/en/hidden/secret.md':
    '# Secret Page\n\nShould not appear in search index.\n',
  'content/ja/guides/quickstart.md': `# クイックスタート

Etch アプリをすばやく構築します。

## インストール手順

パッケージをインストールして実行します。
`,
}

describe('build_search_index and search_docs', () => {
  it('indexes searchable docs sections, strips code fences, and deep-links matches', async () => {
    const site = await load_site(await make_site(DOCS_SITE_FILES))
    const en_index = await build_search_index(site, 'en')

    expect(en_index.version).toBe(2)
    expect(en_index.records.map(({ slug }) => slug)).toEqual([
      'guides',
      'guides/quickstart',
    ])
    expect(search_docs(en_index, 'FENCE_BOILERPLATE')).toEqual([])

    const [wgsl_hit] = search_docs(en_index, 'wgsl')

    expect(wgsl_hit).toMatchObject({
      href: '/guides/quickstart#shader-pipeline',
      title: 'Quickstart',
      heading: 'Shader Pipeline',
      breadcrumbs: ['Guides'],
    })
    expect(wgsl_hit?.snippet).toContain('WGSL')
    expect(wgsl_hit?.matches.length).toBeGreaterThan(0)
  })

  it('supports fuzzy title matching and CJK substring search', async () => {
    const site = await load_site(await make_site(DOCS_SITE_FILES))
    const [en_index, ja_index] = await Promise.all([
      build_search_index(site, 'en'),
      build_search_index(site, 'ja'),
    ])
    const [fuzzy_hit] = search_docs(en_index, 'qkst')
    const [cjk_hit] = search_docs(ja_index, 'インストール')

    expect(fuzzy_hit?.title).toBe('Quickstart')
    expect(cjk_hit?.href).toContain('/ja/guides/quickstart#')
    expect(cjk_hit?.title).toBe('クイックスタート')
  })

  it('weights title > heading > breadcrumb > body', () => {
    const index = create_search_index([
      {
        slug: 'body-match',
        href: '/docs/body-match' as const,
        title: 'Other Page',
        breadcrumbs: ['Docs'],
        sections: [
          { id: 's', heading: 'Details', text: 'Learn routing here' },
        ],
      },
      {
        slug: 'heading-match',
        href: '/docs/heading-match' as const,
        title: 'Guides',
        breadcrumbs: ['Docs'],
        sections: [{ id: 'routing', heading: 'Routing', text: 'Overview' }],
      },
      {
        slug: 'title-match',
        href: '/docs/title-match' as const,
        title: 'Routing',
        breadcrumbs: ['Docs'],
        sections: [{ id: '', heading: '', text: 'Overview' }],
      },
    ])
    const hits = search_docs(index, 'routing')

    expect(hits.map(({ record }) => record.slug)).toEqual([
      'title-match',
      'heading-match',
      'body-match',
    ])
  })

  it('indexes GitHub-compatible heading IDs and skips manual leading breadcrumbs', async () => {
    const site = await load_site(
      await make_site({
        'prophecy.toml': MINIMAL,
        'content/docs.toml': 'preset = "docs"\ntitle = "Docs"\n',
        'content/en/docs/README.md': '# Docs Home\n',
        'content/en/docs/guide.md': `[Docs](./README.md) › Manual Crumb

# Troubleshooting

## 6. Dev Warning Reference

Inspect \`Agent & CI\` diagnostics here.

## Agent & CI Verification

Run headless verification checks.
`,
      }),
    )
    const index = await build_search_index(site, 'en')
    const guide = index.records.find(({ slug }) => slug === 'docs/guide')

    expect(guide?.sections.map(({ id }) => id)).toEqual([
      '6-dev-warning-reference',
      'agent--ci-verification',
    ])
    expect(search_docs(index, 'Manual Crumb')).toEqual([])
  })

  it('preserves inline spacing around code, emphasis, links, and punctuation', async () => {
    const site = await load_site(
      await make_site({
        'prophecy.toml': MINIMAL,
        'content/docs.toml': 'preset = "docs"\ntitle = "Docs"\n',
        'content/en/docs/inline.md': `# Inline Spacing

Parses Markdown with **Comark** and \`comark\`-toml.

Overrides for (\`pre\`, \`blockquote\`, \`h2\`–\`h4\`, and [\`a\`](https://example.com)).

- First item
- Second item
`,
      }),
    )
    const index = await build_search_index(site, 'en')
    const [page] = index.records
    const text = page?.sections[0]?.text

    expect(text).toContain('Parses Markdown with Comark and comark-toml.')
    expect(text).toContain('Overrides for (pre, blockquote, h2–h4, and a).')
    expect(text).toContain('First item Second item')
  })

  it('builds a v2 inverted SearchIndex and supports typo tolerance (Damerau-Levenshtein)', async () => {
    expect(damerau_levenshtein('prohpecy', 'prophecy', 2)).toBe(1)
    expect(damerau_levenshtein('prophecy', 'prophecy', 2)).toBe(0)
    expect(damerau_levenshtein('prhopecy', 'prophecy', 2)).toBe(2)
    expect(
      damerau_levenshtein('completely', 'prophecy', 2),
    ).toBeGreaterThan(2)

    const site = await load_site(
      await make_site({
        'prophecy.toml': MINIMAL,
        'content/docs.toml': 'preset = "docs"\ntitle = "Docs"\n',
        'content/en/docs/intro.md': `# Prophecy Guide

Prophecy compiles TOML and Markdown into fast static sites.
`,
        'content/en/docs/config.md': `# Configuration

Configure prophecy.toml and defineConfig options.
`,
      }),
    )
    const bundle = await build_search_index(site, 'en')

    expect(bundle.version).toBe(2)
    expect(bundle.postings.prophecy).toBeDefined()

    const typo_hits = search_docs(bundle, 'prohpecy')
    const exact_hits = search_docs(bundle, 'prophecy')

    expect(typo_hits.length).toBeGreaterThan(0)
    expect(typo_hits[0]?.record.slug).toBe('docs/intro')
    expect(exact_hits[0]?.score).toBeGreaterThan(typo_hits[0]?.score ?? 0)
  })

  it('indexes CLI flags and code identifiers from fenced blocks while ranking prose higher', async () => {
    const site = await load_site(
      await make_site({
        'prophecy.toml': MINIMAL,
        'content/docs.toml': 'preset = "docs"\ntitle = "Docs"\n',
        'content/en/docs/cli.md': `# CLI Reference

## Check Command

Validate site links and assets.

\`\`\`bash
# IGNORED_COMMENT_TOKEN
prophecy check --strict --config prophecy.toml
\`\`\`

## Config Helper

\`\`\`ts
/* ALSO_IGNORED_BLOCK_COMMENT */
export default defineConfig({ root: 'docs' })
\`\`\`
`,
      }),
    )
    const bundle = await build_search_index(site, 'en')
    const strict_hits = search_docs(bundle, '--strict')
    const define_hits = search_docs(bundle, 'defineConfig')

    expect(strict_hits[0]).toMatchObject({
      href: '/docs/cli#check-command',
      heading: 'Check Command',
    })
    expect(define_hits[0]).toMatchObject({
      href: '/docs/cli#config-helper',
      heading: 'Config Helper',
    })
    expect(search_docs(bundle, 'IGNORED_COMMENT_TOKEN')).toEqual([])
    expect(search_docs(bundle, 'ALSO_IGNORED_BLOCK_COMMENT')).toEqual([])
  })

  it('filters hits by collection and returns up to 2 strong distinct sections per page', () => {
    const index = create_search_index([
      {
        slug: 'guides/cli',
        href: '/guides/cli' as const,
        title: 'CLI Workflows',
        collection: 'guides',
        breadcrumbs: ['Guides'],
        sections: [
          {
            id: 'check',
            heading: 'Check Mode',
            text: 'Run validation in strict mode.',
            code: 'prophecy check --strict',
          },
          {
            id: 'build',
            heading: 'Build Mode',
            text: 'Run production builds in strict mode.',
            code: 'prophecy build --strict',
          },
          {
            id: 'preview',
            heading: 'Preview Mode',
            text: 'Preview locally.',
          },
        ],
      },
      {
        slug: 'api/options',
        href: '/api/options' as const,
        title: 'API Options',
        collection: 'api',
        breadcrumbs: ['API'],
        sections: [
          {
            id: 'strict',
            heading: 'Strict Option',
            text: 'Enables strict validation.',
          },
        ],
      },
    ])

    const guides_only = search_docs(index, 'strict', {
      collection: 'guides',
    })
    const api_only = search_docs(index, 'strict', { collection: 'api' })

    expect(guides_only.map(({ href }) => href)).toEqual([
      '/guides/cli#check',
      '/guides/cli#build',
    ])
    expect(api_only.map(({ href }) => href)).toEqual([
      '/api/options#strict',
    ])

    // Title-only match must NOT duplicate unrelated sections on the same page.
    const title_only = search_docs(index, 'workflows', {
      collection: 'guides',
    })

    expect(title_only).toHaveLength(1)
  })
})

describe('virtual docs modules', () => {
  it('exposes search loader, per-locale search chunks, and optional components module', async () => {
    const root = await make_site({
      ...DOCS_SITE_FILES,
      'src/components.ts': 'export const components = {}\n',
    })
    const plugin = prophecy({ root })

    await plugin.buildStart()

    const search_id = plugin.resolveId(VIRTUAL_SEARCH_ID)
    const en_id = plugin.resolveId(`${VIRTUAL_SEARCH_PREFIX}en`)
    const comp_id = plugin.resolveId(VIRTUAL_COMPONENTS_ID)

    expect(search_id).toBe(`\0${VIRTUAL_SEARCH_ID}`)
    expect(en_id).toBe(`\0${VIRTUAL_SEARCH_PREFIX}en`)
    expect(comp_id).toBe(`\0${VIRTUAL_COMPONENTS_ID}`)

    const loader_code = search_id ? await plugin.load(search_id) : ''
    const en_code = en_id ? await plugin.load(en_id) : ''
    const comp_code = comp_id ? await plugin.load(comp_id) : ''

    expect(loader_code).toContain('virtual:prophecy/search/en')
    expect(loader_code).toContain('virtual:prophecy/search/ja')
    expect(en_code).toContain('Shader Pipeline')
    expect(comp_code).toContain('components.ts')
  })

  it('returns empty components and empty search loader on non-docs sites', async () => {
    const root = await make_site({
      'prophecy.toml': MINIMAL,
      'content/en/index.md': '# Plain Home\n',
    })
    const plugin = prophecy({ root })

    await plugin.buildStart()

    const search_id = plugin.resolveId(VIRTUAL_SEARCH_ID)
    const comp_id = plugin.resolveId(VIRTUAL_COMPONENTS_ID)

    expect(search_id && (await plugin.load(search_id))).toContain(
      'version: 2, records: [], postings: {}',
    )
    expect(comp_id && (await plugin.load(comp_id))).toContain(
      'export const components = {}',
    )
  })
})

describe('docs strings collection and browser purity', () => {
  it('collects docs.* strings ONLY for docs sites', async () => {
    const docs_root = await make_site(DOCS_SITE_FILES)
    const plain_root = await make_site({
      'prophecy.toml': MINIMAL,
      'content/en/index.md': '# Plain\n',
    })

    const docs_declared = await collect_site_strings(docs_root)
    const plain_declared = await collect_site_strings(plain_root)

    expect(
      docs_declared.some(({ key }) => key === 'docs.search.button'),
    ).toBe(true)
    expect(
      docs_declared.find(({ key }) => key === 'docs.search.noResults')
        ?.placeholders,
    ).toEqual(['query'])
    expect(plain_declared.some(({ key }) => key.startsWith('docs.'))).toBe(
      false,
    )
    expect(docsStrings.search.noResults({ query: 'wgsl' })).toBe(
      'No results for "wgsl"',
    )
  })

  it('keeps @ekesti/prophecy/runtime 100% browser-pure and free of docs-only exports', async () => {
    const client_entry = fileURLToPath(
      new URL('../src/client.ts', import.meta.url),
    )
    const built = await Bun.build({
      entrypoints: [client_entry],
      target: 'browser',
      format: 'esm',
    })

    expect(built.success).toBe(true)
    const bundle = await built.outputs[0]?.text()

    expect(bundle).toBeDefined()
    for (const forbidden of [
      'limn-hl',
      'smol-toml',
      'comark',
      'node:fs',
      'zod',
      'search_docs',
      'docsStrings',
    ]) {
      expect(bundle).not.toContain(forbidden)
    }
  })
})

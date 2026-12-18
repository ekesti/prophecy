import { describe, expect, it } from 'bun:test'
import { fileURLToPath } from 'node:url'

import { search_docs } from '#src/docs/search-client.ts'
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
import { make_site, MINIMAL } from '#test/site.ts'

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
    const en_records = await build_search_index(site, 'en')

    expect(en_records.map(({ slug }) => slug)).toEqual([
      'guides',
      'guides/quickstart',
    ])
    expect(search_docs(en_records, 'FENCE_BOILERPLATE')).toEqual([])

    const [wgsl_hit] = search_docs(en_records, 'wgsl')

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
    const [en_records, ja_records] = await Promise.all([
      build_search_index(site, 'en'),
      build_search_index(site, 'ja'),
    ])
    const [fuzzy_hit] = search_docs(en_records, 'qkst')
    const [cjk_hit] = search_docs(ja_records, 'インストール')

    expect(fuzzy_hit?.title).toBe('Quickstart')
    expect(cjk_hit?.href).toContain('/ja/guides/quickstart#')
    expect(cjk_hit?.title).toBe('クイックスタート')
  })

  it('weights title > heading > breadcrumb > body', () => {
    const records = [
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
    ]
    const hits = search_docs(records, 'routing')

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
    const records = await build_search_index(site, 'en')
    const guide = records.find(({ slug }) => slug === 'docs/guide')

    expect(guide?.sections.map(({ id }) => id)).toEqual([
      '6-dev-warning-reference',
      'agent--ci-verification',
    ])
    expect(search_docs(records, 'Manual Crumb')).toEqual([])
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
    const records = await build_search_index(site, 'en')
    const [page] = records
    const text = page?.sections[0]?.text

    expect(text).toContain('Parses Markdown with Comark and comark-toml.')
    expect(text).toContain('Overrides for (pre, blockquote, h2–h4, and a).')
    expect(text).toContain('First item Second item')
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
      'return []',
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

  it('keeps @ekesti/prophecy/runtime 100% browser-pure', async () => {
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
    ]) {
      expect(bundle).not.toContain(forbidden)
    }
  })
})

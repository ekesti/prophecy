import { describe, expect, it } from 'bun:test'
import { mkdir, mkdtemp, writeFile } from 'node:fs/promises'
import { tmpdir } from 'node:os'
import { join } from 'node:path'

import { defineComarkPlugin } from 'comark'
import type { MarkdownDocument } from 'comark'

import { parse_markdown } from '../src/content/markdown'
import {
  detectForge,
  forgeBlobUrl,
  forgeEditUrl,
  forgeLabel,
} from '../src/docs/forge'
import {
  github_slugify,
  parse_doc_markdown,
  preprocess_markdown,
  validate_mermaid,
} from '../src/docs/markdown'
import type { I18nSpec } from '../src/i18n'

const EN_ONLY: I18nSpec = { default: 'en', locales: ['en'], fallback: {} }
const MULTI_I18N: I18nSpec = {
  default: 'en',
  locales: ['en', 'ja'],
  fallback: {},
}
const REPO = {
  url: 'https://github.com/ekesti/etch',
  branch: 'main',
  dir: 'docs',
}

type _Node = MarkdownDocument['nodes'][number]
type _El = [string, Record<string, unknown>, ..._Node[]]

function find_elements(nodes: readonly _Node[], tag: string): _El[] {
  const out: _El[] = []

  for (const node of nodes) {
    if (!Array.isArray(node) || typeof node[0] !== 'string') continue
    if (node[0] === tag) out.push(node as _El)
    out.push(...find_elements(node.slice(2) as _Node[], tag))
  }
  return out
}

function syntax_tokens(node: _El): _El[] {
  return find_elements([node], 'span').filter(([, attrs]) =>
    String(attrs.class).startsWith('p-syn-'),
  )
}

function pre_lines(pre: _El | undefined): _El[] {
  const code = pre?.[2] as _El | undefined

  return code ? (code.slice(2) as _El[]) : []
}

async function catch_error(run: () => Promise<unknown>): Promise<Error> {
  try {
    await run()
  } catch (error) {
    return error instanceof Error ? error : new Error(String(error))
  }
  throw new Error('Expected promise to reject')
}

describe('parse_doc_markdown', () => {
  it('labels wide tables with the authored column names for small screens', async () => {
    const parsed = await parse_doc_markdown(
      '| Key | `Type` | 説明 |\n|---|---|---|\n| title | string | Name |',
      { key: 'docs/api', locale: 'en', i18n: EN_ONLY, highlight: false },
    )
    const cells = find_elements(parsed.document.nodes, 'td')

    expect(cells.map(([, props]) => props['data-column'])).toEqual([
      'Key',
      'Type',
      '説明',
    ])
  })

  it('extracts nested ToC (h2..h4) and strips leading H1 when requested', async () => {
    const md = `+++
title = "Frontmatter Title"
+++

# Heading One

Intro paragraph here.

## Section A

### Subsection A1

#### Deep A1a

## Section B
`
    const parsed = await parse_doc_markdown(md, {
      key: 'docs/intro',
      locale: 'en',
      i18n: EN_ONLY,
      stripLeadingH1: true,
      highlight: false,
    })

    expect(parsed.title).toBe('Heading One')
    expect(parsed.description).toBe('Intro paragraph here.')
    expect(find_elements(parsed.document.nodes, 'h1')).toHaveLength(0)
    expect(find_elements(parsed.document.nodes, 'p')).toHaveLength(1)
    expect(parsed.toc).toEqual([
      {
        id: 'section-a',
        text: 'Section A',
        depth: 2,
        children: [
          {
            id: 'subsection-a1',
            text: 'Subsection A1',
            depth: 3,
            children: [{ id: 'deep-a1a', text: 'Deep A1a', depth: 4 }],
          },
        ],
      },
      { id: 'section-b', text: 'Section B', depth: 2 },
    ])
  })

  it('handles etch-style leading breadcrumb before H1 and strips it with H1', async () => {
    const cases = [
      '[Etch Docs](../README.md) › [Getting Started](./README.md)',
      '[Etch Docs](./README.md) › AI Agent Guide',
      '[Etch Docs](../README.md) › **Getting Started**',
      '[Etch Docs](../README.md) › [Getting Started](./README.md) › Troubleshooting & FAQ',
    ]

    const results = await Promise.all(
      cases.map((crumb) =>
        parse_doc_markdown(
          `${crumb}\n\n# Quickstart\n\nBuild your first Etch app in five minutes.\n`,
          {
            key: 'docs/getting-started/quickstart',
            collection: 'docs',
            file: 'getting-started/quickstart.md',
            locale: 'en',
            i18n: EN_ONLY,
            stripLeadingH1: true,
            highlight: false,
          },
        ),
      ),
    )

    for (const parsed of results) {
      expect(parsed.title).toBe('Quickstart')
      expect(parsed.description).toBe(
        'Build your first Etch app in five minutes.',
      )
      expect(find_elements(parsed.document.nodes, 'h1')).toHaveLength(0)
      expect(find_elements(parsed.document.nodes, 'p')).toHaveLength(1)
    }

    // Normal prose before H1 must NOT be stripped.
    const proseBeforeH1 = `See [Guide](./guide.md) for background.\n\n# Quickstart\n\nBody text.\n`
    const kept = await parse_doc_markdown(proseBeforeH1, {
      key: 'docs/quickstart',
      locale: 'en',
      i18n: EN_ONLY,
      stripLeadingH1: true,
      highlight: false,
    })

    expect(find_elements(kept.document.nodes, 'p')).toHaveLength(2)
  })

  it('generates GitHub-compatible heading IDs for digits, punctuation, duplicates, and explicit overrides', async () => {
    expect(github_slugify('6. Dev Warning Reference')).toBe(
      '6-dev-warning-reference',
    )
    expect(github_slugify('Agent & CI Verification: Quick Recipe')).toBe(
      'agent--ci-verification-quick-recipe',
    )
    expect(
      github_slugify('Light/Dark Theme Switching & Custom Design Tokens'),
    ).toBe('lightdark-theme-switching--custom-design-tokens')
    expect(
      github_slugify(
        'End-to-End Shipping Checklist (macOS / Windows / Linux)',
      ),
    ).toBe('end-to-end-shipping-checklist-macos--windows--linux')

    const md = `# API Guide

## 6. Dev Warning Reference

## Agent & CI Verification: Quick Recipe

## \`etch build\` & \`etch dev\`

## Overview

## Overview

## Custom Heading {#custom-anchor}

## インストール手順
`
    const parsed = await parse_doc_markdown(md, {
      key: 'docs/api',
      locale: 'en',
      i18n: EN_ONLY,
      stripLeadingH1: true,
      highlight: false,
    })

    expect(parsed.toc.map(({ id }) => id)).toEqual([
      '6-dev-warning-reference',
      'agent--ci-verification-quick-recipe',
      'etch-build--etch-dev',
      'overview',
      'overview-1',
      'custom-anchor',
      'インストール手順',
    ])
  })

  it('rewrites relative .md, README.md, localized links, and escaping repo links', async () => {
    const md = `
- [Docs Home](../README.md)
- [Section](./README.md)
- [CLI](../tooling-and-testing/cli-reference.md#etch-build)
- [Same Page](#overview)
- [External](https://example.com)
- [LLMs](../../llms.txt)
- [Flake](../../flake.nix)
- [Example](../../examples/showcase/showcase_test.go#L10)
`
    const parsed = await parse_doc_markdown(md, {
      key: 'docs/getting-started/quickstart',
      collection: 'docs',
      file: 'getting-started/quickstart.md',
      locale: 'ja',
      i18n: MULTI_I18N,
      repo: REPO,
      highlight: false,
    })
    const hrefs = find_elements(parsed.document.nodes, 'a').map(
      ([, attrs]) => attrs.href,
    )

    expect(hrefs).toEqual([
      '/ja/docs',
      '/ja/docs/getting-started',
      '/ja/docs/tooling-and-testing/cli-reference#etch-build',
      '#overview',
      'https://example.com',
      'https://github.com/ekesti/etch/blob/main/llms.txt',
      'https://github.com/ekesti/etch/blob/main/flake.nix',
      'https://github.com/ekesti/etch/blob/main/examples/showcase/showcase_test.go#L10',
    ])

    const [, , , , external] = find_elements(parsed.document.nodes, 'a')

    expect(external?.[1].target).toBe('_blank')
    expect(external?.[1].rel).toBe('noopener noreferrer')
  })

  it('rewrites escaping links from collection root README.md to repo blob URLs', async () => {
    const md = 'See [LLMs](../llms.txt) and [Agents](../AGENTS.md).'
    const parsed = await parse_doc_markdown(md, {
      key: 'docs/README',
      collection: 'docs',
      file: 'README.md',
      locale: 'en',
      i18n: EN_ONLY,
      repo: REPO,
      highlight: false,
    })
    const hrefs = find_elements(parsed.document.nodes, 'a').map(
      ([, attrs]) => attrs.href,
    )

    expect(hrefs).toEqual([
      'https://github.com/ekesti/etch/blob/main/llms.txt',
      'https://github.com/ekesti/etch/blob/main/AGENTS.md',
    ])
  })

  it('resolves cross-collection internal .md links for in-tree collections while keeping mounted-source repo escapes', async () => {
    const docsRepo = {
      url: 'https://github.com/ekesti/prophecy',
      branch: 'main',
      dir: 'sites/docs',
    }
    const inTreeMd = `
- [Components Reference](../reference/components.md)
- [Home](../index.md)
- [Root License](../../../../../LICENSE)
`
    const inTree = await parse_doc_markdown(inTreeMd, {
      key: 'guides/authoring',
      collection: 'guides',
      mounted: false,
      file: 'content/en/guides/authoring.md',
      locale: 'en',
      i18n: MULTI_I18N,
      repo: docsRepo,
      highlight: false,
    })
    const inTreeLinks = find_elements(inTree.document.nodes, 'a')

    expect(inTreeLinks.map(([, attrs]) => attrs.href)).toEqual([
      '/reference/components',
      '/',
      'https://github.com/ekesti/prophecy/blob/main/LICENSE',
    ])
    expect(inTreeLinks.map(([, attrs]) => attrs.target)).toEqual([
      undefined,
      undefined,
      '_blank',
    ])

    const mountedMd = `
- [Docs Home](../README.md)
- [LLMs](../../llms.txt)
- [Agents](../../AGENTS.md)
`
    const mounted = await parse_doc_markdown(mountedMd, {
      key: 'docs/getting-started/quickstart',
      collection: 'docs',
      mounted: true,
      file: 'getting-started/quickstart.md',
      locale: 'en',
      i18n: EN_ONLY,
      repo: REPO,
      hasSlug: () => true,
      highlight: false,
    })
    const mountedLinks = find_elements(mounted.document.nodes, 'a')

    expect(mountedLinks.map(([, attrs]) => attrs.href)).toEqual([
      '/docs',
      'https://github.com/ekesti/etch/blob/main/llms.txt',
      'https://github.com/ekesti/etch/blob/main/AGENTS.md',
    ])
    expect(mountedLinks.map(([, attrs]) => attrs.target)).toEqual([
      undefined,
      '_blank',
      '_blank',
    ])
  })

  it('highlights TS with token classes, filename, highlights, and lines', async () => {
    const md =
      '```ts [src/app.ts] {1,3} lines\nconst a = 1\nconst b = 2\nconst c = 3\n```\n'
    const parsed = await parse_doc_markdown(md, {
      key: 'docs/code',
      locale: 'en',
      i18n: EN_ONLY,
    })
    const [ts_pre] = find_elements(parsed.document.nodes, 'pre')

    expect(ts_pre).toBeDefined()
    if (!ts_pre) return

    expect(ts_pre[1]).toMatchObject({
      filename: 'src/app.ts',
      language: 'ts',
      lines: true,
      raw: 'const a = 1\nconst b = 2\nconst c = 3',
      class: 'p-highlight',
    })

    const ts_code = ts_pre[2] as _El
    const ts_lines = ts_code.slice(2) as _El[]

    expect(ts_lines).toHaveLength(3)
    expect(ts_lines[0]?.[1]['data-highlighted']).toBe('')
    expect(ts_lines[1]?.[1]['data-highlighted']).toBeUndefined()
    expect(ts_lines[2]?.[1]['data-highlighted']).toBe('')
    expect(syntax_tokens(ts_code)).toContainEqual([
      'span',
      { class: 'p-syn-kwd' },
      'const',
    ])
  })

  it('preserves multiline tokens, empty lines and Unicode text', async () => {
    const raw = '/* 文档 🌱\n\nnotes */\nconst title = "<p>"'
    const parsed = await parse_doc_markdown(`\`\`\`ts\n${raw}\n\`\`\``, {
      key: 'docs/code',
      locale: 'en',
      i18n: EN_ONLY,
    })
    const [pre] = find_elements(parsed.document.nodes, 'pre')
    const code = pre[2] as _El
    const lines = code.slice(2) as _El[]

    expect(pre[1].raw).toBe(raw)
    expect(lines).toHaveLength(4)
    expect(lines[1].slice(2)).toEqual([])
    expect(
      syntax_tokens(code)
        .filter(([, attrs]) => attrs.class === 'p-syn-cmnt')
        .map((token) => token[2]),
    ).toEqual(['/* 文档 🌱', 'notes */'])
  })

  it('highlights field types and opted-in inline types only', async () => {
    const source =
      '::field{name="config" type="Array<{ enabled?: boolean }>"}\nExample.\n::\n\n`number`{.ts-type} and `number`'
    const options = { key: 'docs/types', locale: 'en', i18n: EN_ONLY }
    const parsed = await parse_doc_markdown(source, options)
    const [field] = find_elements(parsed.document.nodes, 'field')
    const [typed, plain] = find_elements(parsed.document.nodes, 'code')

    expect(syntax_tokens(field)).toContainEqual([
      'span',
      { class: 'p-syn-type' },
      'boolean',
    ])
    expect(syntax_tokens(typed)).toContainEqual([
      'span',
      { class: 'p-syn-type' },
      'number',
    ])
    expect(syntax_tokens(plain)).toHaveLength(0)
    const disabled = await parse_doc_markdown(source, {
      ...options,
      highlight: false,
    })

    expect(find_elements(disabled.document.nodes, 'span')).toHaveLength(0)
  })

  it('supports lang prop on param-field and <lang>-type inline code classes', async () => {
    const source =
      '::param-field{name="NewWindow" lang="go" type="func(opts WindowOptions) (*Window, error)"}\nCreates a window.\n::\n\n`func(*ui.Ctx)`{.go-type}'
    const parsed = await parse_doc_markdown(source, {
      key: 'docs/go-types',
      locale: 'en',
      i18n: EN_ONLY,
    })
    const [field] = find_elements(parsed.document.nodes, 'param-field')
    const [inline_go] = find_elements(parsed.document.nodes, 'code')

    expect(syntax_tokens(field)).toContainEqual([
      'span',
      { class: 'p-syn-kwd' },
      'func',
    ])
    expect(syntax_tokens(inline_go)).toContainEqual([
      'span',
      { class: 'p-syn-kwd' },
      'func',
    ])
  })

  it('highlights WGSL and falls back cleanly on unknown langs', async () => {
    const md = `\`\`\`wgsl
@vertex fn main() -> @builtin(position) vec4<f32> { return vec4<f32>(0.0); }
\`\`\`

\`\`\`unknownlang
plain text fallback
\`\`\`
`
    const parsed = await parse_doc_markdown(md, {
      key: 'docs/code',
      locale: 'en',
      i18n: EN_ONLY,
    })
    const [wgsl_pre, unknown_pre] = find_elements(
      parsed.document.nodes,
      'pre',
    )

    expect(syntax_tokens(wgsl_pre)).toContainEqual([
      'span',
      { class: 'p-syn-kwd' },
      'fn',
    ])
    expect(syntax_tokens(unknown_pre)).toHaveLength(0)
    expect(unknown_pre?.[1]).toMatchObject({
      language: 'unknownlang',
      raw: 'plain text fallback',
    })
  })

  it('renders mermaid diagrams to scoped SVGs at build time and falls back on invalid syntax', async () => {
    const md = `\`\`\`mermaid
graph TD
  A --> B
\`\`\`

\`\`\`mermaid
not-a-valid-diagram-syntax
\`\`\`
`
    const parsed = await parse_doc_markdown(md, {
      key: 'docs/diagrams',
      locale: 'en',
      i18n: EN_ONLY,
    })
    const [valid_pre, invalid_pre] = find_elements(
      parsed.document.nodes,
      'pre',
    )
    const valid_attrs = valid_pre?.[1] ?? {}

    expect(valid_attrs).toMatchObject({
      language: 'mermaid',
      raw: 'graph TD\n  A --> B',
    })
    expect(valid_attrs.class).toBeUndefined()
    expect(valid_attrs.svg).toContain('<svg class="p-mermaid-svg"')
    expect(valid_attrs.svg).toContain('viewBox=')
    expect(valid_attrs.svg).toContain('--p-mmd-w:')
    expect(valid_attrs.svg).toContain('id="p-mmd-')
    expect(valid_attrs.svg).not.toContain('fonts.googleapis.com')
    expect(valid_attrs.svg).not.toContain('<style>')
    expect(invalid_pre?.[1].svg).toBeUndefined()
  })

  it('supports go, sh, bash, json, toml, svelte, html, css, and md languages', async () => {
    const langs = [
      ['go', 'package main\nfunc main() {}'],
      ['sh', 'echo "hi"'],
      ['bash', 'set -euo pipefail'],
      ['json', '{"ok": true}'],
      ['toml', 'preset = "docs"'],
      ['svelte', '<script>let x = $state(0)</script><p>{x}</p>'],
      ['html', '<div class="a">hi</div>'],
      ['css', 'body { color: red; }'],
      ['md', '# Title'],
    ] as const
    const md = langs
      .map(([lang, code]) => `\`\`\`${lang}\n${code}\n\`\`\``)
      .join('\n\n')
    const parsed = await parse_doc_markdown(md, {
      key: 'docs/langs',
      locale: 'en',
      i18n: EN_ONLY,
    })
    const pres = find_elements(parsed.document.nodes, 'pre')

    expect(pres).toHaveLength(langs.length)
    for (const pre of pres) {
      expect(pre[1].class).toBe('p-highlight')
      expect(syntax_tokens(pre).length).toBeGreaterThan(0)
      expect(typeof pre[1].raw).toBe('string')
    }
  })

  it('preserves GitHub alerts for ProseBlockquote -> Callout rendering', async () => {
    const md = '> [!TIP]\n> Useful tip here.\n'
    const parsed = await parse_doc_markdown(md, {
      key: 'docs/alerts',
      locale: 'en',
      i18n: EN_ONLY,
      highlight: false,
    })
    const quotes = find_elements(parsed.document.nodes, 'blockquote')

    expect(quotes).toHaveLength(1)
    expect(quotes[0]?.[1].as).toBe('tip')
  })

  it('supports Comark footnotes and emoji plugins without polluting ToC', async () => {
    const md = `# Overview

## Notes

Ship fast :rocket: with footnotes[^1].

[^1]: Built into Prophecy 0.2.
`
    const parsed = await parse_doc_markdown(md, {
      key: 'docs/notes',
      locale: 'en',
      i18n: EN_ONLY,
      stripLeadingH1: true,
      highlight: false,
    })
    const paragraphs = find_elements(parsed.document.nodes, 'p')
    const sups = find_elements(parsed.document.nodes, 'sup')
    const sections = find_elements(parsed.document.nodes, 'section')

    expect(paragraphs[0]?.[2]).toContain('🚀')
    expect(sups).toHaveLength(1)
    expect(sups[0]?.[1].class).toBe('footnote-ref')
    expect(sections.some(([, attrs]) => attrs.class === 'footnotes')).toBe(
      true,
    )
    expect(parsed.toc.map(({ id }) => id)).toEqual(['notes'])
  })

  it('interpolates {{vars}}, unescapes \\{{vars}}, and preserves unknown placeholders', async () => {
    const md =
      'Prophecy {{version}} (active={{active}}, count={{count}}), literal \\{{version}}, unknown {{missing}}.'
    const parsed = await parse_doc_markdown(md, {
      key: 'docs/vars',
      locale: 'en',
      i18n: EN_ONLY,
      highlight: false,
      vars: { version: '0.2.0', active: true, count: 42 },
    })
    const [p] = find_elements(parsed.document.nodes, 'p')

    expect(p?.[2]).toBe(
      'Prophecy 0.2.0 (active=true, count=42), literal {{version}}, unknown {{missing}}.',
    )
  })

  it('expands VitePress <<< code snippets with #region extraction and highlight lines', async () => {
    const fixture_root = await mkdtemp(join(tmpdir(), 'prophecy-snippet-'))

    await mkdir(join(fixture_root, 'examples'), { recursive: true })
    await writeFile(
      join(fixture_root, 'examples', 'demo.ts'),
      [
        'const hidden = 0',
        '// #region setup',
        '  const a = 1',
        '  const b = 2',
        '  const c = 3',
        '  const d = 4',
        '  const e = 5',
        '// #endregion',
        'const tail = 9',
      ].join('\n'),
    )

    const md = [
      '<<< @/examples/demo.ts#setup{1,3-5}',
      '',
      '```md',
      '<<< @/examples/demo.ts#setup',
      '```',
    ].join('\n')
    const parsed = await parse_doc_markdown(md, {
      key: 'docs/snippets',
      locale: 'en',
      i18n: EN_ONLY,
      root: fixture_root,
    })
    const [snippet_pre, example_pre] = find_elements(
      parsed.document.nodes,
      'pre',
    )
    const lines = pre_lines(snippet_pre)

    expect(snippet_pre?.[1]).toMatchObject({
      language: 'ts',
      filename: 'examples/demo.ts',
      raw: 'const a = 1\nconst b = 2\nconst c = 3\nconst d = 4\nconst e = 5',
    })
    expect(lines.map(([, attrs]) => attrs['data-highlighted'])).toEqual([
      '',
      undefined,
      '',
      '',
      '',
    ])
    expect(example_pre?.[1].raw).toBe('<<< @/examples/demo.ts#setup')
  })

  it('inlines ::include partials with vars and guards against traversal and cycles', async () => {
    const files: Readonly<Record<string, string>> = {
      '_partials/intro.md':
        'Included from {{pkg}}!\n\n::include{src="_partials/leaf.md"}',
      '_partials/leaf.md': 'Shared leaf.',
      '_partials/a.md': '::include{src="_partials/b.md"}',
      '_partials/b.md': '::include{src="_partials/a.md"}',
    }
    const read_include = async (src: string) => files[src]
    const parsed = await parse_doc_markdown(
      '::include{src="_partials/intro.md"}\n\n::include{src="_partials/leaf.md"}',
      {
        key: 'docs/partials',
        locale: 'en',
        i18n: EN_ONLY,
        highlight: false,
        vars: { pkg: 'Prophecy' },
        readInclude: read_include,
      },
    )
    const paragraphs = find_elements(parsed.document.nodes, 'p').map(
      (p) => p[2],
    )

    expect(paragraphs).toEqual([
      'Included from Prophecy!',
      'Shared leaf.',
      'Shared leaf.',
    ])

    const traversal = await catch_error(() =>
      parse_doc_markdown('::include{src="../../etc/passwd"}', {
        key: 'docs/bad',
        locale: 'en',
        i18n: EN_ONLY,
        readInclude: read_include,
      }),
    )
    const absolute = await catch_error(() =>
      parse_doc_markdown('::include{src="/etc/passwd"}', {
        key: 'docs/abs',
        locale: 'en',
        i18n: EN_ONLY,
        readInclude: read_include,
      }),
    )
    const cycle = await catch_error(() =>
      parse_doc_markdown('::include{src="_partials/a.md"}', {
        key: 'docs/cycle',
        locale: 'en',
        i18n: EN_ONLY,
        readInclude: read_include,
      }),
    )

    expect(traversal.message).toMatch(/escapes root/i)
    expect(absolute.message).toMatch(/escapes root/i)
    expect(cycle.message).toMatch(/cyclic/i)
  })

  it('parses VitePress/Shiki [!code] line directives across comment styles and strips annotations', async () => {
    const md = [
      '```ts',
      'const old = 1 // [!code --]',
      'const next = 2 // [!code ++]',
      'const key = 3 // [!code focus]',
      'const bad = 4 /* [!code error] */',
      'const warn = 5 // [!code warning]',
      '```',
      '',
      '```sh',
      'echo "added" # [!code ++]',
      '```',
      '',
      '```sql',
      'SELECT 1 -- [!code --]',
      '```',
      '',
      '```html',
      '<div>ok</div> <!-- [!code warning] -->',
      '```',
    ].join('\n')
    const parsed = await parse_doc_markdown(md, {
      key: 'docs/directives',
      locale: 'en',
      i18n: EN_ONLY,
    })
    const [ts_pre, sh_pre, sql_pre, html_pre] = find_elements(
      parsed.document.nodes,
      'pre',
    )
    const ts_attrs = pre_lines(ts_pre).map(([, attrs]) => attrs)

    expect(ts_pre?.[1]['data-has-focus']).toBe('')
    expect(ts_pre?.[1].raw).toBe(
      'const old = 1\nconst next = 2\nconst key = 3\nconst bad = 4\nconst warn = 5',
    )
    expect(ts_attrs).toEqual([
      { 'class': 'line', 'data-diff': 'remove' },
      { 'class': 'line', 'data-diff': 'add' },
      { 'class': 'line', 'data-focus': '' },
      { 'class': 'line', 'data-severity': 'error' },
      { 'class': 'line', 'data-severity': 'warning' },
    ])
    expect([sh_pre, sql_pre, html_pre].map((pre) => pre?.[1].raw)).toEqual([
      'echo "added"',
      'SELECT 1',
      '<div>ok</div>',
    ])
    expect(sh_pre?.[1]['data-has-focus']).toBeUndefined()
    expect(
      [sh_pre, sql_pre, html_pre].map((pre) => pre_lines(pre)[0]?.[1]),
    ).toEqual([
      { 'class': 'line', 'data-diff': 'add' },
      { 'class': 'line', 'data-diff': 'remove' },
      { 'class': 'line', 'data-severity': 'warning' },
    ])
  })

  it('rewrites escaping repo links for GitLab, Codeberg, and Bitbucket via forgeBlobUrl', async () => {
    const cases = [
      {
        url: 'https://gitlab.com/ekesti/prophecy',
        expected:
          'https://gitlab.com/ekesti/prophecy/-/blob/main/README.md',
      },
      {
        url: 'https://codeberg.org/ekesti/prophecy',
        expected:
          'https://codeberg.org/ekesti/prophecy/src/branch/main/README.md',
      },
      {
        url: 'https://bitbucket.org/ekesti/prophecy',
        expected:
          'https://bitbucket.org/ekesti/prophecy/src/main/README.md',
      },
    ] as const

    const results = await Promise.all(
      cases.map(async ({ url }) => {
        const parsed = await parse_doc_markdown('[Root](../README.md)', {
          key: 'docs/README',
          collection: 'docs',
          file: 'README.md',
          locale: 'en',
          i18n: EN_ONLY,
          repo: { url, branch: 'main', dir: 'docs' },
          highlight: false,
        })

        return find_elements(parsed.document.nodes, 'a')[0]?.[1].href
      }),
    )

    expect(results).toEqual(cases.map(({ expected }) => expected))
  })

  it('sets lazy/async attributes on images and rewrites co-located relative assets', async () => {
    const md = [
      '![Diagram](./arch.png "Architecture")',
      '',
      '![Remote](https://example.com/pic.png)',
      '',
      '![Root](/static/logo.svg)',
    ].join('\n')
    const parsed = await parse_doc_markdown(md, {
      key: 'docs/images',
      locale: 'en',
      i18n: EN_ONLY,
      highlight: false,
      resolveAsset: (rel) =>
        rel === './arch.png' ? '/_assets/docs/arch.png' : undefined,
    })
    const imgs = find_elements(parsed.document.nodes, 'img')

    expect(imgs.map(([, attrs]) => attrs.src)).toEqual([
      '/_assets/docs/arch.png',
      'https://example.com/pic.png',
      '/static/logo.svg',
    ])
    for (const [, attrs] of imgs) {
      expect(attrs.loading).toBe('lazy')
      expect(attrs.decoding).toBe('async')
    }
  })

  it('validates Mermaid diagrams and reports syntax errors via onMermaidError', async () => {
    expect(validate_mermaid('graph TD\n  A --> B')).toBeUndefined()
    expect(validate_mermaid('not-a-valid-diagram')).toBeDefined()
    expect(validate_mermaid('   ')).toBe('Empty Mermaid diagram')

    const errors: { readonly source: string; readonly message: string }[] =
      []
    const md =
      '```mermaid\ngraph TD\n  A --> B\n```\n\n```mermaid\ninvalid syntax here\n```\n'

    await parse_doc_markdown(md, {
      key: 'docs/mmd',
      locale: 'en',
      i18n: EN_ONLY,
      onMermaidError: (source, message) => {
        errors.push({ source, message })
      },
    })

    expect(errors).toHaveLength(1)
    expect(errors[0]?.source).toBe('invalid syntax here')
    expect(errors[0]?.message.length).toBeGreaterThan(0)
  })
})

describe('forge helpers', () => {
  it('detects forge kinds, human labels, blob URLs, and edit URLs across forges', () => {
    const samples = [
      {
        url: 'https://github.com/ekesti/prophecy.git',
        kind: 'github',
        label: 'GitHub: ekesti/prophecy',
        blob: 'https://github.com/ekesti/prophecy/blob/main/docs/guide.md',
        edit: 'https://github.com/ekesti/prophecy/edit/main/docs/guide.md',
      },
      {
        url: 'https://gitlab.com/ekesti/tools/prophecy/',
        kind: 'gitlab',
        label: 'GitLab: ekesti/tools/prophecy',
        blob: 'https://gitlab.com/ekesti/tools/prophecy/-/blob/main/docs/guide.md',
        edit: 'https://gitlab.com/ekesti/tools/prophecy/-/edit/main/docs/guide.md',
      },
      {
        url: 'https://codeberg.org/ekesti/prophecy',
        kind: 'codeberg',
        label: 'Codeberg: ekesti/prophecy',
        blob: 'https://codeberg.org/ekesti/prophecy/src/branch/main/docs/guide.md',
        edit: 'https://codeberg.org/ekesti/prophecy/_edit/main/docs/guide.md',
      },
      {
        url: 'https://forgejo.example.org/org/docs',
        kind: 'codeberg',
        label: 'Forgejo: org/docs',
        blob: 'https://forgejo.example.org/org/docs/src/branch/main/docs/guide.md',
        edit: 'https://forgejo.example.org/org/docs/_edit/main/docs/guide.md',
      },
      {
        url: 'https://bitbucket.org/ekesti/prophecy',
        kind: 'bitbucket',
        label: 'Bitbucket: ekesti/prophecy',
        blob: 'https://bitbucket.org/ekesti/prophecy/src/main/docs/guide.md',
        edit: 'https://bitbucket.org/ekesti/prophecy/src/main/docs/guide.md',
      },
      {
        url: 'https://git.example.net/team/site',
        kind: 'git',
        label: 'git.example.net/team/site',
        blob: 'https://git.example.net/team/site/blob/main/docs/guide.md',
        edit: 'https://git.example.net/team/site/edit/main/docs/guide.md',
      },
    ] as const

    for (const sample of samples) {
      const repo = { url: sample.url, branch: 'main' }

      expect(detectForge(sample.url)).toBe(sample.kind)
      expect(forgeLabel(sample.url)).toBe(sample.label)
      expect(forgeBlobUrl(repo, '/docs/guide.md')).toBe(sample.blob)
      expect(forgeEditUrl(repo, 'docs/guide.md')).toBe(sample.edit)
    }
  })

  it('skips fenced code blocks and inline code spans during {{vars}} interpolation', async () => {
    const md = [
      'Running {{version}} and \\{{version}}.',
      '',
      'Inline code `{{version}}` and ``{{version}}`` and `\\{{version}}` stay verbatim.',
      '',
      '```yaml',
      'run: echo "${{ secrets.TOKEN }}" {{version}} \\{{version}}',
      '```',
      '',
      '~~~sh',
      'echo {{version}}',
      '~~~',
    ].join('\n')
    const parsed = await parse_doc_markdown(md, {
      key: 'docs/vars-code',
      locale: 'en',
      i18n: EN_ONLY,
      highlight: false,
      vars: { version: '0.2.0' },
    })
    const serialized = JSON.stringify(parsed.document.nodes)

    expect(serialized).toContain('Running 0.2.0 and {{version}}.')
    expect(serialized).toContain('{{version}}')
    expect(serialized).toContain('\\\\{{version}}')
    expect(serialized).toContain('${{ secrets.TOKEN }}')
    expect(serialized).not.toContain('echo 0.2.0')
  })

  it('interpolates {{vars}} inside fenced code blocks opted in with vars meta and strips vars from headers', async () => {
    const md = [
      '```json [package.json] vars',
      '{',
      '  "dep": "^{{version}}",',
      '  "raw": "\\{{version}}",',
      '  "unknown": "{{missing}}"',
      '}',
      '```',
      '',
      '```ts [src/app.ts] vars {1,3} lines',
      'const ver = `v{{version}}`',
      'const lit = "\\{{version}}"',
      'const ci = "${{ secrets.TOKEN }}"',
      '```',
      '',
      '~~~sh vars',
      'echo {{version}}',
      '~~~',
      '',
      '```json [my vars.json]',
      '{"ver": "{{version}}"}',
      '```',
      '',
      '```json myvars',
      '{"ver": "{{version}}"}',
      '```',
    ].join('\n')
    const vars = { version: '0.2.0' }
    const preprocessed = await preprocess_markdown(md, { vars })

    expect(preprocessed).toContain('```json [package.json]\n{')
    expect(preprocessed).toContain('```ts [src/app.ts] {1,3} lines\n')
    expect(preprocessed).toContain('~~~sh\necho 0.2.0\n~~~')
    expect(preprocessed).toContain(
      '```json [my vars.json]\n{"ver": "{{version}}"}',
    )
    expect(preprocessed).toContain('```json myvars\n{"ver": "{{version}}"}')
    expect(preprocessed).not.toContain('[package.json] vars')
    expect(preprocessed).not.toContain('[src/app.ts] vars')
    expect(preprocessed).not.toContain('~~~sh vars')

    const parsed = await parse_doc_markdown(md, {
      key: 'docs/vars-fence',
      locale: 'en',
      i18n: EN_ONLY,
      vars,
    })
    const pres = find_elements(parsed.document.nodes, 'pre')

    expect(pres).toHaveLength(5)
    const [pkg_pre, ts_pre, sh_pre, bracket_pre, word_pre] = pres

    expect(pkg_pre[1]).toMatchObject({
      language: 'json',
      filename: 'package.json',
      raw: '{\n  "dep": "^0.2.0",\n  "raw": "{{version}}",\n  "unknown": "{{missing}}"\n}',
    })
    expect(JSON.stringify(pkg_pre[1].meta ?? '')).not.toContain('vars')
    expect(ts_pre[1]).toMatchObject({
      language: 'ts',
      filename: 'src/app.ts',
      lines: true,
      raw: 'const ver = `v0.2.0`\nconst lit = "{{version}}"\nconst ci = "${{ secrets.TOKEN }}"',
    })
    expect(
      pre_lines(ts_pre).map(([, attrs]) => attrs['data-highlighted']),
    ).toEqual(['', undefined, ''])
    expect(sh_pre[1]).toMatchObject({
      language: 'sh',
      raw: 'echo 0.2.0',
    })
    expect(bracket_pre[1]).toMatchObject({
      filename: 'my vars.json',
      raw: '{"ver": "{{version}}"}',
    })
    expect(word_pre[1].raw).toBe('{"ver": "{{version}}"}')
  })

  it('wires custom Comark plugins into both parse_markdown and parse_doc_markdown', async () => {
    const marker_plugin = defineComarkPlugin(() => ({
      name: 'test-marker',
      post(state) {
        state.tree.meta.customMarker = 'wired'
      },
    }))

    const plain = await parse_markdown('# Plain\n', {
      plugins: [marker_plugin()],
    })
    const doc = await parse_doc_markdown('# Doc\n', {
      key: 'docs/plugin',
      locale: 'en',
      i18n: EN_ONLY,
      highlight: false,
      comarkPlugins: [marker_plugin()],
    })

    expect(plain.meta.customMarker).toBe('wired')
    expect(doc.document.meta.customMarker).toBe('wired')
  })

  it('transforms fenced lineform and lf blocks into lineform component nodes with optional variant, theme, and accent meta', async () => {
    const md = [
      '```lineform',
      'row {',
      '  a: box "Alpha"',
      '  b: box "Beta"',
      '}',
      'a -> b',
      '```',
      '',
      '```lineform sketch theme=nord',
      'row { x: box "Sketch" }',
      '```',
      '',
      '```lineform variant=technical theme="tokyo-night" accent="#975172"',
      'row { y: box "Tech" }',
      '```',
      '',
      '```lf variant="minimal" accent=cyan',
      'row { z: box "Min" }',
      '```',
      '',
      '```lineform theme=catppuccin',
      'row { t: box "Theme" }',
      '```',
      '',
      '```ts',
      'export const keep = true',
      '```',
    ].join('\n')

    const parsed = await parse_doc_markdown(md, {
      key: 'docs/lf',
      locale: 'en',
      i18n: EN_ONLY,
    })
    const lineforms = find_elements(parsed.document.nodes, 'lineform')
    const top_pres = parsed.document.nodes.filter(
      (node): node is _El => Array.isArray(node) && node[0] === 'pre',
    )

    expect(lineforms).toHaveLength(5)
    expect(top_pres).toHaveLength(1)
    // Each transformed lineform node preserves its highlighted source <pre> as child
    for (const lf of lineforms) {
      const child = lf[2] as _El
      expect(child[0]).toBe('pre')
      expect(child[1].class).toBe('p-highlight')
      expect(child[1].raw).toBe(lf[1].source)
    }
    expect(lineforms.map(([, attrs]) => attrs)).toEqual([
      {
        source: 'row {\n  a: box "Alpha"\n  b: box "Beta"\n}\na -> b',
      },
      {
        source: 'row { x: box "Sketch" }',
        variant: 'sketch',
        theme: 'nord',
      },
      {
        source: 'row { y: box "Tech" }',
        variant: 'technical',
        theme: 'tokyo-night',
        accent: '#975172',
      },
      {
        source: 'row { z: box "Min" }',
        variant: 'minimal',
        accent: 'cyan',
      },
      {
        source: 'row { t: box "Theme" }',
        theme: 'catppuccin',
      },
    ])
  })

  it('keeps lineform and mermaid fences as source code blocks when raw, inside code-group, or named with [filename]', async () => {
    const md = [
      ':::code-group',
      '',
      '```lineform [stack.lf]',
      'row { a: box "Tab" }',
      '```',
      '',
      '```mermaid [flow.mmd]',
      'graph TD',
      '  A --> B',
      '```',
      '',
      '```ts [app.ts]',
      'export const x = 1',
      '```',
      '',
      ':::',
      '',
      '```lineform [standalone.lf]',
      'row { b: box "Named" }',
      '```',
      '',
      '```lf raw',
      'row { c: box "Raw" }',
      '```',
      '',
      '```mermaid raw',
      'graph LR',
      '  X --> Y',
      '```',
      '',
      '```mermaid [Titled Diagram]',
      'graph TD',
      '  M --> N',
      '```',
      '',
      '```lineform',
      'row { live: box "Live" }',
      '```',
    ].join('\n')

    const parsed = await parse_doc_markdown(md, {
      key: 'docs/raw-fences',
      locale: 'en',
      i18n: EN_ONLY,
    })
    const lineforms = find_elements(parsed.document.nodes, 'lineform')
    const non_lineform_nodes = parsed.document.nodes.filter(
      (node) => !(Array.isArray(node) && node[0] === 'lineform'),
    )
    const pres = find_elements(non_lineform_nodes, 'pre')

    expect(lineforms.map(([, attrs]) => attrs)).toEqual([
      { source: 'row { live: box "Live" }' },
    ])

    expect(pres).toHaveLength(7)
    expect(
      pres.map(([, attrs]) => attrs.filename ?? attrs.language),
    ).toEqual([
      'stack.lf',
      'flow.mmd',
      'app.ts',
      'standalone.lf',
      'lf',
      'mermaid',
      'Titled Diagram',
    ])
    const mermaid_states = [pres[1], pres[5], pres[6]].map((el) => {
      const svg = el?.[1].svg

      return {
        raw: el?.[1]['data-raw'],
        hasSvg:
          typeof svg === 'string' &&
          svg.includes('<svg class="p-mermaid-svg"'),
      }
    })

    expect(mermaid_states).toEqual([
      { raw: '', hasSvg: false },
      { raw: '', hasSvg: false },
      { raw: undefined, hasSvg: true },
    ])
  })

  it('runs user comarkPlugins before syntax_highlight so generated pre blocks are highlighted', async () => {
    const emit_code = defineComarkPlugin(() => ({
      name: 'test-emit-code',
      post(state) {
        state.tree.nodes.push([
          'pre',
          { language: 'ts' },
          ['code', { class: 'language-ts' }, 'export const n = 1'],
        ])
      },
    }))

    const parsed = await parse_doc_markdown('# Intro\n', {
      key: 'docs/plugin-pre',
      locale: 'en',
      i18n: EN_ONLY,
      comarkPlugins: [emit_code()],
    })
    const [pre] = find_elements(parsed.document.nodes, 'pre')

    expect(pre?.[1].class).toBe('p-highlight')
    expect(pre?.[1].raw).toBe('export const n = 1')
    expect(pre_lines(pre)).toHaveLength(1)
  })

  it('seeds SSR tab headers on :::tabs and :::code-group containers', async () => {
    const md = [
      ':::tabs',
      '::tab{label="npm" value="npm" badge="default"}',
      'npm i lineform',
      '::',
      '::tab{label="bun"}',
      'bun add lineform',
      '::',
      ':::',
      '',
      ':::code-group',
      '```lineform [stack.lf]',
      'row { a: box "A" }',
      '```',
      '```ts [app.ts]',
      'export const ok = true',
      '```',
      ':::',
    ].join('\n')

    const parsed = await parse_doc_markdown(md, {
      key: 'docs/ssr-tabs',
      locale: 'en',
      i18n: EN_ONLY,
    })
    const [tabsEl] = find_elements(parsed.document.nodes, 'tabs')
    const [cgEl] = find_elements(parsed.document.nodes, 'code-group')

    expect(tabsEl?.[1].tabs).toEqual([
      { label: 'npm', value: 'npm', badge: 'default' },
      { label: 'bun' },
    ])
    expect(cgEl?.[1].tabs).toEqual([
      { label: 'stack.lf', badge: 'lineform' },
      { label: 'app.ts', badge: 'ts' },
    ])
  })

  it('syntax-highlights lineform, lf, and <<< .lf snippets via limn-hl', async () => {
    const sample = [
      '@title "Pipeline"',
      '// edge flow',
      'row gap=2 {',
      '  api: box "API" tone=blue',
      '  db: store "DB"',
      '  api#e -> db#w "SQL" curve=smooth',
      '}',
    ].join('\n')
    const md = [
      '```lineform',
      sample,
      '```',
      '',
      '```lf raw',
      sample,
      '```',
      '',
      '<<< ./demo.lf',
    ].join('\n')

    const parsed = await parse_doc_markdown(md, {
      key: 'docs/lf-hl',
      locale: 'en',
      i18n: EN_ONLY,
      readInclude: async (src) => (src === 'demo.lf' ? sample : undefined),
    })
    const [live] = find_elements(parsed.document.nodes, 'lineform')
    const pres = find_elements(parsed.document.nodes, 'pre')

    expect(live).toBeDefined()
    expect(pres).toHaveLength(3)
    expect(pres[2]?.[1].language).toBe('lineform')
    for (const pre of pres) {
      const spans = find_elements([pre], 'span')
      const classes = new Set(spans.map(([, attrs]) => attrs.class))

      expect(classes.has('p-syn-kwd')).toBe(true)
      expect(classes.has('p-syn-type')).toBe(true)
      expect(classes.has('p-syn-str')).toBe(true)
      expect(classes.has('p-syn-prop')).toBe(true)
      expect(classes.has('p-syn-const')).toBe(true)
      expect(classes.has('p-syn-oper')).toBe(true)
      expect(classes.has('p-syn-cmnt')).toBe(true)
    }
  })
})

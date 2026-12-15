import { describe, expect, it } from 'bun:test'

import type { MarkdownDocument } from 'comark'

import { github_slugify, parse_doc_markdown } from '#src/docs/markdown.ts'
import type { I18nSpec } from '#src/i18n.ts'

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
})

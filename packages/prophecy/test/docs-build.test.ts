import { describe, expect, it } from 'bun:test'
import { readdir, readFile } from 'node:fs/promises'
import { join } from 'node:path'

import {
  buildThemeInitHead,
  sanitizeFontFamily,
} from '#src/docs/shell/helpers.ts'
import { run_build } from '#src/engine/run.ts'

import { make_site } from './site.ts'

async function read_files_recursive(
  dir: string,
  ext: string,
): Promise<readonly { readonly path: string; readonly content: string }[]> {
  const entries = await readdir(dir, {
    recursive: true,
    withFileTypes: true,
  })
  const matching = entries
    .filter((entry) => entry.isFile() && entry.name.endsWith(ext))
    .map((entry) => join(entry.parentPath, entry.name))
    .toSorted()

  return Promise.all(
    matching.map(async (path) => ({
      path,
      content: await readFile(path, 'utf8'),
    })),
  )
}

const DOCS_PROPHECY_TOML = `prophecy = 1

[site]
id = "acme-docs"
title = { en = "Acme Docs", ja = "Acme ドキュメント" }
description = { en = "Complete guide to Acme", ja = "Acme の完全ガイド" }

[i18n]
default = "en"
locales = ["en", "ja"]

[repo]
url = "https://github.com/ekesti/acme"
branch = "main"
dir = "docs-site"

[theme]
accent = "#b83a1b"
scheme = "auto"

[theme.fonts]
display = "'Archivo Variable', sans-serif"
sans = "'Inter Variable', sans-serif"
mono = "'IBM Plex Mono', monospace"

[[versions]]
label = "v2.0"
current = true

[[versions]]
label = "v1.0"
url = "https://v1.acme.example"

[build]
out = "dist"
`

const GETTING_STARTED_MD = `+++
title = "Getting Started"
description = "Install and configure Acme in minutes."
cover = "/guide.svg"
badge = "New"
+++

# Getting Started

Welcome to Acme. Read [Configuration](./configuration.md) or browse the [API Reference](../api/index.md).

## Installation

::callout
+++
type = "tip"
title = "Fast Install"
+++
Run \`bun add acme\` to install the latest release.
::

:::tabs
::tab{label="Bun"}
Install with Bun.
::
::tab{label="npm"}
Install with npm.
::
:::

:::steps
::step{title="Create config"}
Add a \`prophecy.toml\` file.
::
::step{title="Run build"}
Build static HTML pages.
::
:::

## Example Code

\`\`\`ts [src/app.ts] {2}
export function greet(name: string): string {
  return \`Hello, \${name}!\`
}
\`\`\`

## Project Layout

::file-tree
+++
title = "Workspace"
highlight = ["prophecy.toml"]
entries = ["prophecy.toml", { name = "content/", children = ["guides.toml", "api.toml"] }]
+++
::

:::cards{cols=2}
::card{title="Configuration" href="/guides/configuration" description="Tune every option."}
::
::card{title="API Reference" href="/api" description="Inspect every export."}
::
:::
`

const ZERO_CODE_DOCS_FILES: Readonly<Record<string, string>> = {
  'prophecy.toml': DOCS_PROPHECY_TOML,
  'static/guide.svg': '<svg xmlns="http://www.w3.org/2000/svg"/>',
  'content/guides.toml': `preset = "docs"
title = { en = "Guides", ja = "ガイド" }

[order]
"." = ["getting-started", "configuration"]
`,
  'content/api.toml': `preset = "docs"
title = { en = "API Reference", ja = "API リファレンス" }
`,
  'content/ja/_strings.toml': `[docs.page]
untranslated = "このページはまだ日本語に翻訳されていません。"
viewOriginal = "原文を見る"

[docs.toc]
title = "目次"
`,
  'content/en/guides/README.md': `+++
title = "Guides Overview"
description = "Start learning Acme."
+++

# Guides Overview

Begin with [Getting Started](./getting-started.md).
`,
  'content/en/guides/getting-started.md': GETTING_STARTED_MD,
  'content/en/guides/configuration.md': `+++
title = "Configuration"
description = "Configure Prophecy TOML options."
+++

# Configuration

## Basic Options

Customize theme and locales.

::param-field{name="title" type="string"}
Site title.
::

::param-field
+++
name = "nav"
default = "[]"
+++
Navigation links.
::

::field{name="count" default="0"}
Count.
::

::field{name="enabled" default="false"}
Enabled.
::
`,
  'content/ja/guides/getting-started.md': `+++
title = "はじめに"
description = "数分で Acme をセットアップします。"
+++

# はじめに

## インストール

日本語のガイドです。
`,
  'content/en/api/index.md': `+++
title = "API Overview"
description = "Public TypeScript exports."
+++

# API Overview

## Core Functions

Use \`createClient()\` to get started.
`,
}

describe('docs preset E2E build', () => {
  it('builds a zero-code multi-collection Comark docs site with Limn, MDC, i18n fallback, and lazy search chunks', async () => {
    const root = await make_site(ZERO_CODE_DOCS_FILES)

    await run_build({ dir: root })

    const dist = join(root, 'dist')
    const [guidesIndex, gettingStarted, jaTranslated, jaFallback, apiHtml] =
      await Promise.all([
        readFile(join(dist, 'guides.html'), 'utf8'),
        readFile(join(dist, 'guides', 'getting-started.html'), 'utf8'),
        readFile(
          join(dist, 'ja', 'guides', 'getting-started.html'),
          'utf8',
        ),
        readFile(join(dist, 'ja', 'guides', 'configuration.html'), 'utf8'),
        readFile(join(dist, 'api.html'), 'utf8'),
      ])

    // README.md folder index renders at /guides
    expect(guidesIndex).toContain('Guides Overview')
    expect(guidesIndex).not.toContain('class="p-print')
    expect(gettingStarted).toContain('href="/guide.svg"')
    expect(guidesIndex).toContain('href="/guides/getting-started"')

    // Theme anti-FOUC script, accent token, versions, and locale switcher
    expect(gettingStarted).toContain('dataset.theme')
    expect(gettingStarted).toContain('p-site-footer')
    expect(gettingStarted).toContain('--p-user-accent:#b83a1b')
    expect(gettingStarted).toContain(
      "--p-user-font-display:'Archivo Variable', sans-serif",
    )
    expect(gettingStarted).toContain(
      "--p-user-font-sans:'Inter Variable', sans-serif",
    )
    expect(gettingStarted).toContain(
      "--p-user-font-mono:'IBM Plex Mono', monospace",
    )
    expect(gettingStarted).toContain('v2.0')
    expect(gettingStarted).toContain('href="/ja/guides/getting-started"')

    // Sidebar nav, collection switcher, badge, breadcrumbs, pagination, edit link
    expect(gettingStarted).toContain('class="p-sidebar')
    expect(gettingStarted).toContain('API Reference')
    expect(gettingStarted).toContain('New')
    expect(gettingStarted).toContain('class="p-breadcrumbs')
    expect(gettingStarted).toContain('class="p-pagination')
    expect(gettingStarted).toContain('href="/guides/configuration"')
    expect(gettingStarted).toContain(
      'https://github.com/ekesti/acme/edit/main/docs-site/content/en/guides/getting-started.md',
    )

    // ToC anchors matching headings
    expect(gettingStarted).toContain('class="p-toc-rail')
    expect(gettingStarted).toContain('href="#installation"')
    expect(gettingStarted).toContain('href="#example-code"')
    expect(gettingStarted).toContain('href="#project-layout"')

    expect(gettingStarted).toContain('p-syn-kwd')
    expect(gettingStarted).toContain('p-syn-func')
    expect(jaFallback).toContain('p-syn-type')
    expect(gettingStarted).toContain('src/app.ts')
    expect(gettingStarted).toContain('data-highlighted')

    // Rewritten relative .md links (including cross-collection internal links)
    expect(gettingStarted).toContain('href="/api"')
    expect(gettingStarted).not.toContain(
      'https://github.com/ekesti/acme/blob/main/docs-site/content/en/api/index.md',
    )

    // Rendered Comark MDC components with TOML block props
    expect(gettingStarted).toContain('p-callout')
    expect(gettingStarted).toContain('Fast Install')
    expect(gettingStarted).toContain('p-tabs')
    expect(gettingStarted).toContain('p-steps')
    expect(gettingStarted).toContain('p-cards')
    expect(gettingStarted).toContain('p-file-tree')
    expect(gettingStarted).toContain('Workspace')
    expect(gettingStarted).toContain('data-highlighted="true"')

    // Second collection rendered cleanly
    expect(apiHtml).toContain('API Overview')
    expect(apiHtml).toContain('href="#core-functions"')

    // Translated ja page uses custom _strings.toml ToC heading
    expect(jaTranslated).toContain('<html lang="ja">')
    expect(jaTranslated).toContain('はじめに')
    expect(jaTranslated).toContain('目次')
    expect(jaTranslated).not.toContain('p-fallback-banner')

    // Untranslated ja page shows localized fallback notice + canonical to en
    expect(jaFallback).toContain('<html lang="ja">')
    expect(jaFallback).toContain('p-fallback-banner')
    expect(jaFallback.match(/class="p-param-default /g)).toHaveLength(3)
    for (const literal of ['[]', '0', 'false']) {
      expect(jaFallback).toContain(`>${literal}</code>`)
    }
    expect(jaFallback).toContain(
      'このページはまだ日本語に翻訳されていません。',
    )
    expect(jaFallback).toContain('原文を見る')
    expect(jaFallback).toContain(
      '<link rel="canonical" href="/guides/configuration"',
    )

    // Lazy per-locale search chunks are emitted and client bundle has zero server deps
    const clientJs = await read_files_recursive(
      join(dist, '_app', 'immutable'),
      '.js',
    )
    const hasEnSearchChunk = clientJs.some(
      ({ content }) =>
        content.includes('Getting Started') &&
        content.includes('/guides/getting-started'),
    )
    const hasJaSearchChunk = clientJs.some(
      ({ content }) =>
        content.includes('はじめに') &&
        content.includes('/ja/guides/getting-started'),
    )

    expect(hasEnSearchChunk).toBe(true)
    expect(hasJaSearchChunk).toBe(true)

    const allClientSource = clientJs
      .map(({ content }) => content)
      .join('\n')

    expect(allClientSource).not.toContain('limn-hl')
    expect(allClientSource).not.toContain('smol-toml')
    expect(allClientSource).not.toContain('node:fs')
    expect(allClientSource).not.toContain('parseMarkdown')
    expect(allClientSource).not.toContain('zod')
  }, 45_000)

  it('prerenders folder redirects for docs collections without an index page', async () => {
    const root = await make_site({
      'prophecy.toml': `prophecy = 1

[site]
id = "redirect-docs"
title = "Redirect Docs"

[[nav]]
to = "docs"
label = "Docs"

[build]
out = "dist"
`,
      'content/docs.toml': `preset = "docs"
title = "Docs"
`,
      'content/en/docs/01-intro.md': `+++
title = "Introduction"
+++

# Introduction

First page in docs.
`,
    })

    await run_build({ dir: root })

    const [rootRedirectHtml, redirectHtml, introHtml] = await Promise.all([
      readFile(join(root, 'dist', 'index.html'), 'utf8'),
      readFile(join(root, 'dist', 'docs.html'), 'utf8'),
      readFile(join(root, 'dist', 'docs', 'intro.html'), 'utf8'),
    ])

    expect(rootRedirectHtml).toContain('/docs/intro')
    expect(redirectHtml).toContain('/docs/intro')
    expect(introHtml).toContain('Introduction')
  }, 45_000)

  it('supports overriding built-in Comark components via src/components.ts', async () => {
    const root = await make_site({
      'prophecy.toml': `prophecy = 1

[site]
id = "custom-docs"
title = "Custom Docs"
preset = "docs"

[build]
out = "dist"
`,
      'content/en/index.md': `+++
title = "Home"
+++

# Home

::callout{title="Overridden Notice"}
Rendered by a site-local component override.
::
`,
      'src/custom-callout.svelte': `<script lang="ts">
  import type { Snippet } from 'svelte'
  let { title, children }: { title?: string; children?: Snippet } = $props()
</script>
<div class="site-callout" data-custom-callout="yes">
  <strong>{title}</strong>
  {@render children?.()}
</div>
`,
      'src/components.ts': `import CustomCallout from './custom-callout.svelte'

export const components = {
  Callout: CustomCallout,
}
`,
    })

    await run_build({ dir: root })

    const html = await readFile(join(root, 'dist', 'index.html'), 'utf8')

    expect(html).toContain('data-custom-callout="yes"')
    expect(html).toContain('Overridden Notice')
    expect(html).toContain('Rendered by a site-local component override.')
  }, 45_000)

  it('builds GitHub-authored docs with no frontmatter, GitHub anchors, manual breadcrumbs, alerts, Mermaid, tables, and details', async () => {
    const root = await make_site({
      'prophecy.toml': `prophecy = 1

[site]
id = "gh-docs"
title = "GitHub Docs"

[repo]
url = "https://github.com/ekesti/etch"
branch = "main"
dir = "docs"

[build]
out = "dist"
`,
      'content/docs.toml': `preset = "docs"
title = "Documentation"
source = "./docs-src"

[order]
"." = ["guide"]
`,
      'docs-src/README.md': `# Project Documentation

See [Dev Warnings](./guide.md#6-dev-warning-reference), [Agent & CI](./guide.md#agent--ci-verification-quick-recipe), and [LLMs](../llms.txt).

> [!TIP]
> Start here for an overview.

\`\`\`mermaid
flowchart LR
  A[Input] --> B[Output]
\`\`\`
`,
      'docs-src/guide.md': `[Project Docs](./README.md) › Guide

# Guide

Opening paragraph rendered once in body and used as meta description.

## 6. Dev Warning Reference

| Signal | Behavior |
| --- | --- |
| Warn | First line<br>Second line |

## Agent & CI Verification: Quick Recipe

> [!WARNING]
> Always run verification in CI.

<details>
<summary>Wire format internals</summary>

Binary header details.

</details>
`,
    })

    await run_build({ dir: root })

    const [rootHtml, indexHtml, guideHtml] = await Promise.all([
      readFile(join(root, 'dist', 'index.html'), 'utf8'),
      readFile(join(root, 'dist', 'docs.html'), 'utf8'),
      readFile(join(root, 'dist', 'docs', 'guide.html'), 'utf8'),
    ])

    // Root / redirects to mounted docs collection index
    expect(rootHtml).toContain('/docs')

    // GitHub-compatible cross-page anchor links + repo-escape link + GFM alert + Mermaid label
    expect(indexHtml).toContain(
      'href="/docs/guide#6-dev-warning-reference"',
    )
    expect(indexHtml).toContain(
      'href="/docs/guide#agent--ci-verification-quick-recipe"',
    )
    expect(indexHtml).toContain(
      'href="https://github.com/ekesti/etch/blob/main/llms.txt"',
    )
    expect(indexHtml).toContain('data-type="tip"')
    expect(indexHtml).toContain('data-mermaid=""')
    expect(indexHtml).toContain('data-mermaid-rendered=""')
    expect(indexHtml).toContain('class="p-mermaid-svg"')
    expect(indexHtml).toContain('Flowchart')
    expect(indexHtml).toContain('p-brand-default')
    expect(indexHtml).toContain('p-page-scrollbar')

    // Static builds emit a full styled 404.html page inside SiteShell
    const fallback404 = await readFile(
      join(root, 'dist', '404.html'),
      'utf8',
    )

    expect(fallback404).toContain('p-error-title')
    expect(fallback404).toContain('Page not found')
    expect(fallback404).toContain('noindex, nofollow')
    expect(fallback404).toContain('p-shell')

    // Stripped manual breadcrumb, no duplicated .p-page-lead, preserved SEO meta description
    expect(guideHtml).not.toContain('› Guide')
    expect(guideHtml).not.toContain('class="p-page-lead"')
    expect(guideHtml).toContain(
      'Opening paragraph rendered once in body and used as meta description.',
    )
    expect(guideHtml).toContain('id="6-dev-warning-reference"')
    expect(guideHtml).toContain('id="agent--ci-verification-quick-recipe"')
    expect(guideHtml).toContain('data-type="warning"')
    expect(guideHtml).toContain('<br>')
    expect(guideHtml).toContain('Wire format internals')
  }, 45_000)
})

describe('theme font overrides', () => {
  it('sanitizes font-family stacks and omits empty or unsafe values', () => {
    expect(
      sanitizeFontFamily("  'Inter Variable', system-ui, sans-serif  "),
    ).toBe("'Inter Variable', system-ui, sans-serif")
    expect(
      sanitizeFontFamily('url(https://evil.test/x.css)'),
    ).toBeUndefined()
    expect(
      sanitizeFontFamily('Arial;}</style><script>x</script>'),
    ).toBeUndefined()
    expect(buildThemeInitHead({ scheme: 'auto' })).not.toContain('<style>')
    expect(buildThemeInitHead({ scheme: 'auto' })).not.toContain(
      'scrollBehavior',
    )
    expect(
      buildThemeInitHead({
        scheme: 'dark',
        fonts: { sans: "'Geist', sans-serif", mono: 'bad;injection' },
      }),
    ).toContain(
      "<style>:root{--p-user-font-sans:'Geist', sans-serif;}</style>",
    )
  })
})

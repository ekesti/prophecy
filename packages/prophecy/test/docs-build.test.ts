import { describe, expect, it } from 'bun:test'
import { readdir, readFile } from 'node:fs/promises'
import { join } from 'node:path'

import {
  buildThemeInitHead,
  escapeCssUrl,
  sanitizeFontFamily,
  serializeHeadScript,
} from '../src/docs/shell/helpers'
import { run_build } from '../src/engine/run'
import { make_site } from './site'

const SITES_DOCS_DIR = join(import.meta.dir, '../../../sites/docs')

function extract_tag_section(
  html: string,
  tag: 'header' | 'footer',
): string {
  const cls = tag === 'header' ? 'p-nav-rail' : 'p-site-footer'
  const match = new RegExp(
    `<${tag}\\b[^>]*\\b${cls}\\b[\\s\\S]*?<\\/${tag}>`,
  ).exec(html)

  if (!match) {
    throw new Error(`Missing <${tag} class="...${cls}..."> section`)
  }
  return match[0]
}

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

    // Theme anti-FOUC script, accent token, versions, and footer locale switcher
    const headerHtml = extract_tag_section(gettingStarted, 'header')
    const footerHtml = extract_tag_section(gettingStarted, 'footer')
    const fallback404 = await readFile(join(dist, '404.html'), 'utf8')
    const fallback404Header = extract_tag_section(fallback404, 'header')
    const fallback404Footer = extract_tag_section(fallback404, 'footer')

    expect(gettingStarted).toContain('dataset.theme')
    expect(gettingStarted).not.toContain('p-topnav-probe')
    expect(gettingStarted).not.toContain('p-nav-more')
    expect(gettingStarted).toContain('p-site-footer')
    expect(headerHtml).not.toContain('p-locale-trigger')
    expect(footerHtml).toContain('p-locale-trigger')
    expect(footerHtml).toContain('data-placement="top"')
    expect(fallback404Header).not.toContain('p-locale-trigger')
    expect(fallback404Footer).toContain('p-locale-trigger')
    expect(fallback404Footer).toContain('data-placement="top"')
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
    expect(introHtml).not.toContain('p-nav-more')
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
    expect(indexHtml).not.toContain('p-brand-default')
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

  it('wires 0.2 features: brand layer, head tags, banner, social, dividers, groups, page layout, ProseImg, InlineToc, AI actions, lastUpdated, and plugin hooks', async () => {
    const root = await make_site({
      'prophecy.toml': `prophecy = 1
plugins = ["./src/demo-plugin.ts"]

[site]
id = "prophecy-v02"
title = "Prophecy 0.2 Site"
origin = "https://docs.example.com"

[[site.social]]
icon = "x"
label = "Follow on X"
href = "https://x.com/example"

[repo]
url = "https://gitlab.com/acme/prophecy-demo"
branch = "main"

[theme]
brand = "./src/demo-brand.ts"
accent = "#2d6a4f"
accent_dark = "#6db892"
grain = false

[banner]
id = "launch-02"
text = "Prophecy 0.2 is live"
to = "/guides/start"
tone = "info"
dismissible = true

[[head]]
tag = "meta"
attrs = { name = "x-prophecy-head", content = "enabled" }

[[head]]
tag = "script"
attrs = { "data-analytics" = "demo" }
content = "window.__demoHead = true"

[vars]
version = "0.2.0"

[build]
out = "dist"
`,
      'src/brand.css': `@layer prophecy.brand {
  :root {
    --demo-brand-marker: 1;
  }
}
`,
      'src/demo-brand.ts': `export default {
  name: 'demo-brand',
  styles: ['./brand.css'],
  defaults: {
    footer: { note: '© Demo Brand' },
  },
}
`,
      'src/demo-plugin.ts': `import DemoWidget from './demo-widget.svelte'

export default {
  name: 'demo-plugin',
  components: { DemoWidget },
  dataKey: 'demo',
  loadPageData: async ({ entry }: { readonly entry?: { readonly slug: string } }) => ({
    tag: \`plugin:\${entry?.slug ?? 'unknown'}\`,
  }),
}
`,
      'src/demo-widget.svelte': `<script lang="ts">
  import { PAGE_DATA } from '@ekesti/prophecy/runtime'
  import { getContext } from 'svelte'

  const getPageData = getContext<() => Readonly<Record<string, { readonly tag?: string }>>>(PAGE_DATA)
  const tag = $derived(getPageData?.().demo?.tag ?? 'missing')
</script>
<div class="demo-plugin-box" data-plugin-tag={tag}>{tag}</div>
`,
      'src/slot-badge.svelte': `<span data-prophecy-slot="doc-before">Slot Active</span>
`,
      'src/slots.ts': `import SlotBadge from './slot-badge.svelte'

export const slots = {
  docBefore: SlotBadge,
}
`,
      'content/guides.toml': `preset = "docs"
title = "Guides"
ai_actions = true
image_zoom = true

[order]
"." = ["---Getting Started---", "start", "basics"]

[groups.basics]
title = "Core Basics"
badge = "New"
collapsed = true
`,
      'content/nozoom.toml': `preset = "docs"
title = "Static Media"
ai_actions = false
image_zoom = false
`,
      'content/guides/diagram.svg':
        '<svg xmlns="http://www.w3.org/2000/svg" width="40" height="20"><rect width="40" height="20"/></svg>',
      'content/guides/start.md': `+++
title = "Start Here"
updated = 2026-04-01T00:00:00Z
+++

# Start Here

Running version {{version}}.

::inline-toc{depth=3}
::

## Architecture

![Diagram](./diagram.svg "System diagram")

\`\`\`ts
const added = 1 // [!code ++]
const removed = 2 // [!code --]
const focused = 3 // [!code focus]
\`\`\`

## Plugin Output

::demo-widget
::
`,
      'content/guides/basics/intro.md': '# Basics Intro\n',
      'content/nozoom/gallery.md': `+++
title = "Gallery"
+++

# Gallery

![Static](/guides/diagram.svg "No zoom")
`,
      'content/changelog.md': `+++
layout = "page"
title = "Changelog"
+++

# Changelog

Wide standalone page without docs sidebar.
`,
    })

    await run_build({ dir: root })

    const dist = join(root, 'dist')
    const [startHtml, startMd, galleryHtml, pageHtml, cssFiles, jsFiles] =
      await Promise.all([
        readFile(join(dist, 'guides', 'start.html'), 'utf8'),
        readFile(join(dist, 'guides', 'start.md'), 'utf8'),
        readFile(join(dist, 'nozoom', 'gallery.html'), 'utf8'),
        readFile(join(dist, 'changelog.html'), 'utf8'),
        read_files_recursive(join(dist, '_app', 'immutable'), '.css'),
        read_files_recursive(join(dist, '_app', 'immutable'), '.js'),
      ])
    const allCss = cssFiles.map(({ content }) => content).join('\n')
    const allJs = jsFiles.map(({ content }) => content).join('\n')

    // Head tags, color-scheme, pre-paint banner dismissal, grain off, accent_dark, banner, social, GitLab forge edit/repo
    expect(startHtml).toContain(
      '<meta name="color-scheme" content="light dark"',
    )
    expect(startHtml.match(/<meta\s+name="color-scheme"/g)).toHaveLength(1)
    expect(startHtml).toContain('dataset.bannerDismissed')
    expect(startHtml).toContain('name="x-prophecy-head"')
    expect(startHtml).toContain('data-analytics="demo"')
    expect(startHtml).toContain("dataset.grain='off'")
    expect(startHtml).toContain('--p-user-accent:#2d6a4f')
    expect(startHtml).toContain('--p-user-accent-dark:#6db892')
    expect(startHtml).toContain('p-site-banner')
    expect(startHtml).toContain('Prophecy 0.2 is live')
    expect(startHtml).toContain('Follow on X')
    expect(startHtml).toContain('GitLab: acme/prophecy-demo')
    expect(startHtml).toContain(
      'https://gitlab.com/acme/prophecy-demo/-/edit/main/content/guides/start.md',
    )

    // Named layout slots rendered via virtual:prophecy/slots
    expect(startHtml).toContain('data-prophecy-slot="doc-before"')
    expect(pageHtml).toContain('data-prophecy-slot="doc-before"')

    // Preprocessed Markdown route expands [vars]
    expect(startMd).toContain('Running version 0.2.0.')
    expect(startMd).not.toContain('{{version}}')

    // Sidebar dividers & [groups]
    expect(startHtml).toContain('p-tree-divider-label')
    expect(startHtml).toContain('Getting Started')
    expect(startHtml).toContain('Core Basics')

    // Vars, InlineToc, ProseImg (single close button) + co-located asset, code directives + keyboard focusable pre
    expect(startHtml).toContain('Running version 0.2.0.')
    expect(startHtml).toContain('p-inline-toc')
    expect(startHtml).toContain('p-img-figure')
    expect(startHtml).toContain('src="/guides/diagram.svg"')
    expect(startHtml).toContain('p-img-dialog')
    expect(
      startHtml.match(/aria-label="Close zoomed image"/g),
    ).toHaveLength(1)
    expect(startHtml).toContain('data-diff="add"')
    expect(startHtml).toContain('data-diff="remove"')
    expect(startHtml).toContain('data-has-focus=""')
    expect(startHtml).toContain('tabindex="0"')

    // AI actions (canonical link + local markdown path) & UTC <time> wrapping date only
    expect(startHtml).toContain('p-ai-actions')
    expect(startHtml).toContain('Copy Markdown')
    expect(startHtml).toContain('aria-label="Page actions"')
    expect(startHtml).toContain('https://docs.example.com/guides/start.md')
    expect(allJs).toContain('https://claude.ai/new')
    expect(allJs).toContain('https://chatgpt.com/')
    expect(startHtml).toContain('p-last-updated')
    expect(startHtml).toContain(
      '<time datetime="2026-04-01T00:00:00.000Z">Apr 1, 2026</time>',
    )

    // Plugin component + loadPageData via PROPHECY_PAGE_DATA_KEY
    expect(startHtml).toContain('data-plugin-tag="plugin:guides/start"')

    // Brand layer CSS, plugin cascade layer, and print stylesheet
    expect(allCss).toContain('prophecy.plugins')
    expect(allCss).toContain('@media print')
    expect(allCss).toContain('@layer prophecy.brand')
    expect(allCss).toContain('--demo-brand-marker')
    expect(startHtml).toContain('© Demo Brand')

    // ai_actions = false and image_zoom = false respected
    expect(galleryHtml).not.toContain('p-ai-actions')
    expect(galleryHtml).toContain('data-image-zoom="off"')
    expect(galleryHtml).not.toContain('p-img-dialog')

    // layout = "page" renders PageLayout with .p-prose and without docs sidebar or landing wrapper
    expect(pageHtml).toContain('class="p-page')
    expect(pageHtml).toContain('p-page-article p-prose')
    expect(pageHtml).not.toContain('class="p-sidebar')
    expect(pageHtml).not.toContain('class="p-landing')
  }, 45_000)

  it('builds single-language sites/docs with Prophecy brand, streamlined nav, and multi-column footer', async () => {
    await run_build({ dir: SITES_DOCS_DIR })

    const buildDir = join(SITES_DOCS_DIR, 'build')
    const pages = await Promise.all([
      readFile(join(buildDir, 'index.html'), 'utf8'),
      readFile(join(buildDir, 'guides.html'), 'utf8'),
      readFile(join(buildDir, 'guides', 'authoring.html'), 'utf8'),
      readFile(join(buildDir, 'guides', 'structure.html'), 'utf8'),
      readFile(join(buildDir, 'guides', 'theming.html'), 'utf8'),
      readFile(join(buildDir, 'guides', 'plugins.html'), 'utf8'),
      readFile(join(buildDir, 'guides', 'seo-and-ai.html'), 'utf8'),
      readFile(join(buildDir, 'reference.html'), 'utf8'),
      readFile(join(buildDir, 'reference', 'components.html'), 'utf8'),
      readFile(join(buildDir, 'reference', 'lineform.html'), 'utf8'),
      readFile(join(buildDir, '404.html'), 'utf8'),
    ])

    for (const html of pages) {
      const header = extract_tag_section(html, 'header')
      const footer = extract_tag_section(html, 'footer')
      const navMatch = /<nav class="p-topnav[\s\S]*?<\/nav>/.exec(header)

      expect(header).toContain('>Prophecy</span>')
      expect(header).not.toContain('Prophecy Docs')
      expect(header).not.toContain('p-version-pill')
      expect(header).not.toContain('v0.2')
      expect(header).not.toContain('p-locale-trigger')
      expect(header).not.toContain('p-nav-more')
      expect(header).toContain('p-repo-link')
      expect(navMatch?.[0]).toContain('Guides')
      expect(navMatch?.[0]).toContain('Reference')
      expect(navMatch?.[0]).not.toContain('GitHub')
      expect(footer).toContain('Guides')
      expect(footer).toContain('Reference')
      expect(footer).toContain('Resources')
      expect(footer).toContain('© 2026 Ekesti')
      expect(footer).not.toContain('p-locale-trigger')
      expect(html).not.toContain('1.4.2')
      expect(html).not.toContain('href="/zh-Hans')
      expect(html).not.toContain('hreflang="zh-Hans"')
      expect(html).not.toContain('lf-diag')
      expect(html).toContain('class="p-mobile-rail')
      expect(html).toContain('data-rail-control="home"')
      expect(html).toContain('data-rail-control="navigation"')
      expect(html).toContain('data-rail-control="return"')
      expect(html).not.toContain('data-rail-control="theme"')
    }

    expect(pages[0]).toContain('Prophecy Workspace')
    expect(pages[0]).not.toContain('Prophecy Stack')
    expect(pages[0]).toContain(
      'data-rail-control="toc" data-rail-hidden="true"',
    )
    expect(pages[2]).toContain(
      'data-rail-control="toc" data-rail-hidden="false"',
    )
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
        accent: '#2d6a4f',
        accent_dark: '#6db892',
        grain: false,
        fonts: { sans: "'Geist', sans-serif", mono: 'bad;injection' },
      }),
    ).toContain(
      "<style>:root{--p-user-accent:#2d6a4f;--p-user-accent-dark:#6db892;--p-user-font-sans:'Geist', sans-serif;}</style>",
    )
    expect(
      buildThemeInitHead(
        {
          scheme: 'auto',
          grain: false,
        },
        'launch-02',
      ),
    ).toContain('prophecy-banner:launch-02')
    expect(
      buildThemeInitHead(
        {
          scheme: 'auto',
          grain: false,
        },
        'launch-02',
      ),
    ).toContain('dataset.bannerDismissed="launch-02"')
  })

  it('escapes CSS mask URLs and hardens serializeHeadScript against HTML/attr injection', () => {
    expect(escapeCssUrl('/logo"x)y\\z\n.svg')).toBe(
      '/logo\\"x\\)y\\\\z.svg',
    )
    const script = serializeHeadScript({
      tag: 'script',
      attrs: {
        'data-ok': '1',
        'onclick': 'evil()',
        'bad"><img': 'x',
      },
      content: 'const s = "<!-- </script>"',
    })

    expect(script).toContain('data-ok="1"')
    expect(script).not.toContain('onclick')
    expect(script).not.toContain('<img')
    expect(script).not.toContain('<!--')
    expect(script).toContain('<\\!--')
    expect(script).toContain('<\\/script>')
  })
})

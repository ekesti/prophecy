import { describe, expect, it } from 'bun:test'

import {
  build_docs_page_meta,
  find_folder_redirect,
  is_docs_entry,
  is_docs_site,
} from '#src/docs/nav.ts'
import { computeVisibleNavCount } from '#src/docs/shell/helpers.ts'
import { find_entry, load_site } from '#src/resolve.ts'
import type { Entry, Site } from '#src/resolve.ts'
import { make_site, MINIMAL } from '#test/site.ts'

function require_entry(site: Site, locale: string, slug: string): Entry {
  const found = find_entry(site, locale, slug)

  if (!found) throw new Error(`Missing ${locale}:${slug}`)
  return found.entry
}

describe('docs activation', () => {
  it('stays inactive on plain sites', async () => {
    const plain = await load_site(
      await make_site({
        'prophecy.toml': MINIMAL,
        'content/en/index.md': '# Home\n',
      }),
    )

    expect(is_docs_site(plain)).toBe(false)
    expect(is_docs_entry(plain, require_entry(plain, 'en', ''))).toBe(false)
  })

  it('activates via site preset and honors per-page layout opt-out', async () => {
    const root_docs = await load_site(
      await make_site({
        'prophecy.toml': MINIMAL.replace(
          '[site]\n',
          '[site]\npreset = "docs"\n',
        ),
        'content/en/index.md': '# Docs Home\n',
        'content/en/custom.md': '+++\nlayout = "landing"\n+++\n# Custom\n',
      }),
    )
    const home = require_entry(root_docs, 'en', '')
    const custom = require_entry(root_docs, 'en', 'custom')

    expect(is_docs_site(root_docs)).toBe(true)
    expect(is_docs_entry(root_docs, home)).toBe(true)
    expect(is_docs_entry(root_docs, custom)).toBe(false)
    expect(
      build_docs_page_meta(root_docs, home, 'en').tree.map(
        ({ slug }) => slug,
      ),
    ).toEqual([''])
  })
})

const MULTI_DOCS_FILES: Record<string, string> = {
  'prophecy.toml': `prophecy = 1

[site]
id = "etch"
title = "Etch"

[i18n]
locales = ["en", "ja"]
default = "en"

[repo]
url = "https://github.com/ekesti/etch"
branch = "main"
dir = "site"

[[versions]]
label = "v1.0"
current = true

[[versions]]
label = "v0.9"
url = "https://v0.etch.dev"
`,
  'content/guides.toml': `preset = "docs"
title = { en = "Guides", ja = "ガイド" }
[order]
"." = ["getting-started", "faq"]
"getting-started" = ["install", "quickstart"]
`,
  'content/api.toml': 'preset = "docs"\ntitle = "API"\n',
  'content/en/guides/README.md': '# Guides Overview\n',
  'content/en/guides/getting-started/README.md':
    '+++\nnav_title = "Start Here"\ncollapsed = false\n+++\n# Getting Started\n',
  'content/en/guides/getting-started/install.md':
    '+++\nbadge = "New"\n+++\n# Installation\n',
  'content/en/guides/getting-started/quickstart.md': '# Quickstart\n',
  'content/en/guides/faq.md': '# FAQ\n',
  'content/en/api/core.md': '# Core API\n',
  'content/ja/guides/getting-started/install.md': '# インストール\n',
}

describe('build_docs_page_meta', () => {
  it('keeps the localized docs home outside collection pagination', async () => {
    const site = await load_site(
      await make_site({
        ...MULTI_DOCS_FILES,
        'content/en/index.md':
          '+++\nlayout = "docs"\nbadge = "v1"\n+++\n# Home\n',
        'content/ja/index.md':
          '+++\nlayout = "docs"\nbadge = "v1"\n+++\n# ホーム\n',
      }),
    )
    const home = require_entry(site, 'ja', '')
    const api = require_entry(site, 'ja', 'api/core')
    const meta = build_docs_page_meta(site, api, 'ja')

    expect(meta.home).toEqual(
      build_docs_page_meta(site, home, 'ja').tree[0],
    )
    expect(meta.home).toMatchObject({
      href: '/ja',
      title: 'ホーム',
      badge: 'v1',
    })
    expect(meta.prev).toBeUndefined()
    expect(meta.tree.map(({ slug }) => slug)).toEqual(['api/core'])
  })

  it('lists root docs pages beside collections when the index is a landing', async () => {
    const site = await load_site(
      await make_site({
        ...MULTI_DOCS_FILES,
        'content/en/index.md': '+++\nlayout = "landing"\n+++\n# Home\n',
        'content/en/overview.md': '+++\nlayout = "docs"\n+++\n# Overview\n',
      }),
    )
    const faq = require_entry(site, 'en', 'guides/faq')
    const meta = build_docs_page_meta(site, faq, 'en')

    expect(meta.home).toBeUndefined()
    expect(meta.pages?.map(({ slug, href }) => [slug, href])).toEqual([
      ['overview', '/overview'],
    ])
  })

  it('builds localized collections, breadcrumbs, pagination, editUrl, and versions', async () => {
    const site = await load_site(await make_site(MULTI_DOCS_FILES))
    const install_ja = require_entry(
      site,
      'ja',
      'guides/getting-started/install',
    )
    const meta = build_docs_page_meta(site, install_ja, 'ja')

    expect(meta.collection).toBe('guides')
    expect(meta.home).toBeUndefined()
    expect(meta.outlines?.api).toMatchObject([
      { href: '/ja/api/core', fallback: true },
    ])
    expect(meta.outlines?.guides).toBeUndefined()
    expect(meta.collections).toEqual([
      { id: 'api', title: 'API', href: '/ja/api/core', active: false },
      { id: 'guides', title: 'ガイド', href: '/ja/guides', active: true },
    ])
    expect('nav' in meta).toBe(false)
    expect(meta.breadcrumbs).toEqual([
      { title: 'ガイド', href: '/ja/guides' },
      { title: 'Start Here', href: '/ja/guides/getting-started' },
      { title: 'インストール' },
    ])
    expect(meta.prev).toEqual({
      title: 'Start Here',
      href: '/ja/guides/getting-started',
    })
    expect(meta.next).toEqual({
      title: 'Quickstart',
      href: '/ja/guides/getting-started/quickstart',
      group: 'Start Here',
    })
    expect(meta.editUrl).toBe(
      'https://github.com/ekesti/etch/edit/main/site/content/ja/guides/getting-started/install.md',
    )
    expect(meta.versions).toEqual([
      { label: 'v1.0', current: true },
      { label: 'v0.9', url: 'https://v0.etch.dev', current: false },
    ])
  })

  it('marks fallback, collapsed, and badge flags on sidebar tree nodes', async () => {
    const site = await load_site(await make_site(MULTI_DOCS_FILES))
    const install_en = require_entry(
      site,
      'en',
      'guides/getting-started/install',
    )
    const install_ja = require_entry(
      site,
      'ja',
      'guides/getting-started/install',
    )
    const en_section = build_docs_page_meta(
      site,
      install_en,
      'en',
    ).tree.find(({ name }) => name === 'getting-started')
    const ja_section = build_docs_page_meta(
      site,
      install_ja,
      'ja',
    ).tree.find(({ name }) => name === 'getting-started')

    expect(en_section).toMatchObject({
      collapsed: false,
      children: [
        { name: 'install', title: 'Installation', badge: 'New' },
        { name: 'quickstart', title: 'Quickstart' },
      ],
    })
    expect(ja_section).toMatchObject({
      fallback: true,
      collapsed: false,
      children: [
        { name: 'install', title: 'インストール' },
        { name: 'quickstart', title: 'Quickstart', fallback: true },
      ],
    })
  })

  it('honors prev/next frontmatter overrides, edit_link disable, and folder redirects', async () => {
    const site = await load_site(
      await make_site({
        'prophecy.toml': `${MINIMAL}
[repo]
url = "https://github.com/ekesti/demo"
branch = "main"
`,
        'content/docs.toml': 'preset = "docs"\ntitle = "Docs"\n',
        'content/en/docs/01-intro.md':
          '+++\nprev = false\nnext = "docs/end"\nedit_link = false\n+++\n# Intro\n',
        'content/en/docs/02-middle.md': '# Middle\n',
        'content/en/docs/03-end.md': '# End\n',
      }),
    )
    const intro = require_entry(site, 'en', 'docs/intro')
    const meta = build_docs_page_meta(site, intro, 'en')

    expect(find_folder_redirect(site, 'en', '')).toBe('/docs/intro')
    expect(find_folder_redirect(site, 'en', 'docs')).toBe('/docs/intro')
    expect(meta.prev).toBeUndefined()
    expect(meta.next).toEqual({ title: 'End', href: '/docs/end' })
    expect(meta.editUrl).toBeUndefined()
  })
})

describe('header nav overflow', () => {
  it('keeps all links inline when they fit with the safety buffer', () => {
    // 5 items totaling 420px + 16px gaps = 436px; 464px - 28px buffer = 436px
    expect(
      computeVisibleNavCount(464, [80, 70, 90, 95, 85], 76, 4, 28),
    ).toBe(5)
  })

  it('moves overflowing links into the dropdown early before crowding search', () => {
    // 460px - 28px buffer = 432px < 436px, so overflow kicks in early.
    // With More (76px), budget for inline items is 356px:
    // 80+4=84, +74=158, +94=252, +99=351 <= 356 -> 4 inline, 1 in dropdown.
    expect(
      computeVisibleNavCount(460, [80, 70, 90, 95, 85], 76, 4, 28),
    ).toBe(4)

    // Narrower docs header: 360px - 28px = 332px; minus 76px More = 256px
    // 80+4=84, +74=158, +94=252 <= 256 -> 3 inline, 2 in dropdown.
    expect(
      computeVisibleNavCount(360, [80, 70, 90, 95, 85], 76, 4, 28),
    ).toBe(3)
  })

  it('collapses all items into the dropdown when space is tight', () => {
    expect(computeVisibleNavCount(110, [80, 70, 90], 76, 4, 28)).toBe(0)
    expect(computeVisibleNavCount(0, [80, 70], 76, 4, 28)).toBe(0)
    expect(computeVisibleNavCount(500, [], 76, 4, 28)).toBe(0)
  })
})

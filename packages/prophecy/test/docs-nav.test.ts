import { describe, expect, it } from 'bun:test'

import {
  build_docs_page_meta,
  find_folder_redirect,
  first_clickable_href,
  is_docs_entry,
  is_docs_site,
  is_landing_entry,
  is_page_entry,
} from '#src/docs/nav.ts'
import {
  buildHeaderNavLayout,
  resolveHeaderNavMoreActive,
} from '#src/docs/shell/helpers.ts'
import { build_site_banner, build_site_social } from '#src/docs/site.ts'
import { find_entry, load_site } from '#src/resolve.ts'
import type { Entry, Site } from '#src/resolve.ts'

import { make_site, MINIMAL } from './site.ts'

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

  it('recognizes layout = "page" separately from docs and landing', async () => {
    const site = await load_site(
      await make_site({
        'prophecy.toml': MINIMAL.replace(
          '[site]\n',
          '[site]\npreset = "docs"\n',
        ),
        'content/en/index.md': '+++\nlayout = "landing"\n+++\n# Home\n',
        'content/en/changelog.md':
          '+++\nlayout = "page"\n+++\n# Changelog\n',
        'content/en/guide.md': '# Guide\n',
      }),
    )
    const home = require_entry(site, 'en', '')
    const changelog = require_entry(site, 'en', 'changelog')
    const guide = require_entry(site, 'en', 'guide')

    expect(is_landing_entry(home)).toBe(true)
    expect(is_page_entry(home)).toBe(false)
    expect(is_page_entry(changelog)).toBe(true)
    expect(is_docs_entry(site, changelog)).toBe(false)
    expect(is_landing_entry(changelog)).toBe(false)
    expect(is_docs_entry(site, guide)).toBe(true)
    expect(is_page_entry(guide)).toBe(false)
  })

  it('applies [groups] config and [order] dividers without breaking pagination or breadcrumbs', async () => {
    const site = await load_site(
      await make_site({
        'prophecy.toml': `prophecy = 1

[site]
id = "groups-demo"
title = "Groups Demo"

[i18n]
default = "en"
locales = ["en", "ja"]
`,
        'content/docs.toml': `preset = "docs"
title = "Docs"

[order]
"." = ["---Start---", "intro", "------", "basics"]

[groups.basics]
title = { en = "Core Concepts", ja = "基本概念" }
collapsed = true
badge = "Beta"
`,
        'content/en/docs/intro.md': '# Intro\n',
        'content/en/docs/basics/setup.md': '# Setup\n',
        'content/en/docs/extra.md': '# Extra\n',
      }),
    )
    const intro = require_entry(site, 'en', 'docs/intro')
    const setup_ja = require_entry(site, 'ja', 'docs/basics/setup')
    const en_meta = build_docs_page_meta(site, intro, 'en')
    const ja_meta = build_docs_page_meta(site, setup_ja, 'ja')

    expect(en_meta.tree.map((node) => node.divider ?? node.name)).toEqual([
      'Start',
      'intro',
      '',
      'basics',
      'extra',
    ])
    expect(first_clickable_href(en_meta.tree)).toBe('/docs/intro')
    expect(en_meta.next).toEqual({
      title: 'Setup',
      href: '/docs/basics/setup',
      group: 'Core Concepts',
    })
    const basics_en = en_meta.tree.find((node) => node.name === 'basics')
    const basics_ja = ja_meta.tree.find((node) => node.name === 'basics')

    expect(basics_en).toMatchObject({
      title: 'Core Concepts',
      collapsed: true,
      badge: 'Beta',
    })
    expect(basics_ja).toMatchObject({
      title: '基本概念',
      collapsed: true,
      badge: 'Beta',
    })
    expect(ja_meta.breadcrumbs).toEqual([
      { title: 'Docs' },
      { title: '基本概念' },
      { title: 'Setup' },
    ])
  })

  it('builds multi-forge edit links for GitLab, Codeberg, and Bitbucket', async () => {
    const cases: readonly (readonly [string, string])[] = [
      [
        'https://gitlab.com/acme/project',
        'https://gitlab.com/acme/project/-/edit/main/docs/content/en/docs/intro.md',
      ],
      [
        'https://codeberg.org/acme/project',
        'https://codeberg.org/acme/project/_edit/main/docs/content/en/docs/intro.md',
      ],
      [
        'https://bitbucket.org/acme/project',
        'https://bitbucket.org/acme/project/src/main/docs/content/en/docs/intro.md',
      ],
    ]

    await Promise.all(
      cases.map(async ([url, expected]) => {
        const dir = await make_site({
          'prophecy.toml': `${MINIMAL}
[repo]
url = "${url}"
branch = "main"
dir = "docs"
`,
          'content/docs.toml': 'preset = "docs"\ntitle = "Docs"\n',
          'content/en/docs/intro.md': '# Intro\n',
        })
        const site = await load_site(dir)
        const intro = require_entry(site, 'en', 'docs/intro')

        expect(build_docs_page_meta(site, intro, 'en').editUrl).toBe(
          expected,
        )
      }),
    )
  })

  it('localizes site banner and social links', async () => {
    const site = await load_site(
      await make_site({
        'prophecy.toml': `prophecy = 1

[site]
id = "social-demo"
title = "Social Demo"

[[site.social]]
icon = "x"
label = { en = "Follow on X", ja = "X でフォロー" }
href = "https://x.com/example"

[[site.social]]
href = "https://discord.gg/example"

[i18n]
default = "en"
locales = ["en", "ja"]

[banner]
id = "v02"
text = { en = "Prophecy 0.2 is out!", ja = "Prophecy 0.2 リリース！" }
to = "/docs/intro"
tone = "info"
dismissible = true
`,
        'content/en/index.md': '# Home\n',
      }),
    )

    expect(build_site_banner(site, 'ja')).toEqual({
      id: 'v02',
      text: 'Prophecy 0.2 リリース！',
      href: '/ja/docs/intro',
      tone: 'info',
      dismissible: true,
    })
    expect(build_site_social(site, 'ja')).toEqual([
      { label: 'X でフォロー', href: 'https://x.com/example', icon: 'x' },
      { label: 'discord.gg', href: 'https://discord.gg/example' },
    ])
  })
})

describe('header nav overflow', () => {
  it('keeps 0–2 links inline at every width without a More dropdown', () => {
    for (const count of [0, 1, 2]) {
      const items = Array.from({ length: count }, (_, i) => `item-${i}`)
      const layout = buildHeaderNavLayout(items)

      expect(layout.hasMore).toBe(false)
      expect(layout.moreVisibility).toBe('none')
      expect(
        layout.inline.map(({ item, hideBelow }) => [item, hideBelow]),
      ).toEqual(items.map((item) => [item, 'none']))
      expect(layout.overflow).toEqual([])
      expect(resolveHeaderNavMoreActive(count, count - 1)).toEqual({
        wide: false,
        medium: false,
        docs: false,
      })
    }
  })

  it('keeps 3 links inline on wide/medium bars and collapses all into More on narrow docs bars', () => {
    const items = ['Guides', 'Reference', 'Examples']
    const layout = buildHeaderNavLayout(items)

    expect(layout.hasMore).toBe(true)
    expect(layout.moreVisibility).toBe('docs')
    expect(
      layout.inline.map(({ item, hideBelow }) => [item, hideBelow]),
    ).toEqual([
      ['Guides', 'docs'],
      ['Reference', 'docs'],
      ['Examples', 'docs'],
    ])
    expect(
      layout.overflow.map(({ item, showBelow }) => [item, showBelow]),
    ).toEqual([
      ['Guides', 'docs'],
      ['Reference', 'docs'],
      ['Examples', 'docs'],
    ])

    expect(resolveHeaderNavMoreActive(3, 0)).toEqual({
      wide: false,
      medium: false,
      docs: true,
    })
    expect(resolveHeaderNavMoreActive(3, -1)).toEqual({
      wide: false,
      medium: false,
      docs: false,
    })
  })

  it('keeps 4 links inline on wide bars, 2 + More on medium, and all in More on narrow docs bars', () => {
    const items = ['Guides', 'Reference', 'API', 'GitHub']
    const layout = buildHeaderNavLayout(items)

    expect(layout.hasMore).toBe(true)
    expect(layout.moreVisibility).toBe('medium')
    expect(
      layout.inline.map(({ item, hideBelow }) => [item, hideBelow]),
    ).toEqual([
      ['Guides', 'docs'],
      ['Reference', 'docs'],
      ['API', 'medium'],
      ['GitHub', 'medium'],
    ])
    expect(
      layout.overflow.map(({ item, showBelow }) => [item, showBelow]),
    ).toEqual([
      ['Guides', 'docs'],
      ['Reference', 'docs'],
      ['API', 'medium'],
      ['GitHub', 'medium'],
    ])

    expect(resolveHeaderNavMoreActive(4, 1)).toEqual({
      wide: false,
      medium: false,
      docs: true,
    })
    expect(resolveHeaderNavMoreActive(4, 2)).toEqual({
      wide: false,
      medium: true,
      docs: true,
    })
  })

  it('partitions 5+ links across wide (3 + More), medium (2 + More), and docs (all in More)', () => {
    const items = ['Guides', 'Reference', 'API', 'Examples', 'GitHub']
    const layout = buildHeaderNavLayout(items)

    expect(layout.hasMore).toBe(true)
    expect(layout.moreVisibility).toBe('always')
    expect(
      layout.inline.map(({ item, hideBelow }) => [item, hideBelow]),
    ).toEqual([
      ['Guides', 'docs'],
      ['Reference', 'docs'],
      ['API', 'medium'],
    ])
    expect(
      layout.overflow.map(({ item, showBelow }) => [item, showBelow]),
    ).toEqual([
      ['Guides', 'docs'],
      ['Reference', 'docs'],
      ['API', 'medium'],
      ['Examples', 'always'],
      ['GitHub', 'always'],
    ])

    expect(resolveHeaderNavMoreActive(5, 1)).toEqual({
      wide: false,
      medium: false,
      docs: true,
    })
    expect(resolveHeaderNavMoreActive(5, 2)).toEqual({
      wide: false,
      medium: true,
      docs: true,
    })
    expect(resolveHeaderNavMoreActive(5, 3)).toEqual({
      wide: true,
      medium: true,
      docs: true,
    })
  })
})

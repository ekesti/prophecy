import { describe, expect, it } from 'bun:test'

import { site_paths } from '#src/paths.ts'
import { load_site } from '#src/resolve.ts'
import { make_site, MINIMAL, MULTI } from '#test/site.ts'

describe('site_paths', () => {
  it('lists every default-locale page in every locale', async () => {
    const site = await load_site(
      await make_site({
        'prophecy.toml': MULTI,
        'content/en/index.md': '',
        'content/en/guide/01-install.md': '',
        'content/ja/index.md': '',
      }),
    )

    expect(site_paths(site)).toEqual([
      '/',
      '/guide/install',
      '/ja',
      '/ja/guide/install',
      '/zh-Hans',
      '/zh-Hans/guide/install',
      '/zh-Hant',
      '/zh-Hant/guide/install',
    ])
  })

  it('includes localized root redirects for docs sites without a root index', async () => {
    const site = await load_site(
      await make_site({
        'prophecy.toml': MULTI,
        'content/docs.toml': 'preset = "docs"\n',
        'content/en/docs/01-intro.md': '',
      }),
    )

    expect(site_paths(site)).toEqual([
      '/',
      '/docs/intro',
      '/ja',
      '/ja/docs/intro',
      '/zh-Hans',
      '/zh-Hans/docs/intro',
      '/zh-Hant',
      '/zh-Hant/docs/intro',
    ])
  })

  it('omits root paths for non-docs sites without a root index', async () => {
    const site = await load_site(
      await make_site({
        'prophecy.toml': MINIMAL,
        'content/en/about.md': '',
      }),
    )

    expect(site_paths(site)).toEqual(['/about'])
  })
})

describe('load_site', () => {
  it('throws when the site has errors', async () => {
    const root = await make_site({ 'prophecy.toml': MINIMAL })

    expect(load_site(root)).rejects.toThrow('The site has errors')
  })
})

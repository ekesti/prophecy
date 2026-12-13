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
})

describe('load_site', () => {
  it('throws when the site has errors', async () => {
    const root = await make_site({ 'prophecy.toml': MINIMAL })

    expect(load_site(root)).rejects.toThrow('The site has errors')
  })
})

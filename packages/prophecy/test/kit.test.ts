import { describe, expect, it } from 'bun:test'
import { readFile } from 'node:fs/promises'
import { join } from 'node:path'

import {
  inlang_settings,
  url_patterns,
  write_inlang_project,
} from '#src/inlang.ts'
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

describe('inlang', () => {
  it('derives settings and URL patterns from the spec', async () => {
    const site = await load_site(
      await make_site({
        'prophecy.toml': MULTI,
        'content/en/index.md': '',
      }),
    )
    const settings = inlang_settings(site.spec, './messages/{locale}.json')
    const [pattern] = url_patterns(site.spec)

    expect(settings.baseLocale).toBe('en')
    expect(settings.locales).toEqual(['en', 'ja', 'zh-Hans', 'zh-Hant'])
    expect(pattern?.localized.map(([locale]) => locale)).toEqual([
      'ja',
      'zh-Hans',
      'zh-Hant',
      'en',
    ])
  })
})

describe('write_inlang_project', () => {
  it('points message paths back from the project folder', async () => {
    const root = await make_site({
      'prophecy.toml': MINIMAL,
      'content/en/index.md': '',
    })
    const site = await load_site(root)

    await write_inlang_project(site.spec, {
      project: join(root, '.prophecy/project.inlang'),
      messages: join(root, 'messages'),
    })

    const written = JSON.parse(
      await readFile(
        join(root, '.prophecy/project.inlang/settings.json'),
        'utf8',
      ),
    ) as { 'plugin.inlang.messageFormat': { pathPattern: string } }

    expect(written['plugin.inlang.messageFormat'].pathPattern).toBe(
      '../messages/{locale}.json',
    )
  })
})

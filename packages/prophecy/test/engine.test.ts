import { describe, expect, it } from 'bun:test'
import { existsSync } from 'node:fs'
import {
  mkdir,
  readFile,
  realpath,
  rename,
  rm,
  symlink,
  writeFile,
} from 'node:fs/promises'
import { join } from 'node:path'

import { ensure_kit_link, resolve_adapter } from '#src/engine/adapter.ts'
import {
  build_kit_config,
  resolve_vite_config,
  run_build,
} from '#src/engine/run.ts'
import {
  prepare_workspace,
  sync_workspace_file,
  workspace_files,
} from '#src/engine/workspace.ts'

import { make_site } from './site.ts'

describe('prophecy engine', () => {
  it('builds a zero-code site with only prophecy.toml and markdown content', async () => {
    const root = await make_site({
      'prophecy.toml': `prophecy = 1\n\n[site]\nid = "minimal"\ntitle = "Minimal"\ndescription = "Minimal docs"\n\n[i18n]\nlocales = ["en", "ja"]\ndefault = "en"\n\n[build]\nout = "dist"\n`,
      'content/en/index.md':
        '+++\ntitle = "Hello Prophecy"\n+++\n\n# Welcome\n\nZero-code **markdown** site.\n',
      'content/en/about.md':
        '+++\ntitle = "About"\ndescription = "About page"\n+++\n\nAbout this site.\n',
      'content/ja/index.md':
        '+++\ntitle = "こんにちは"\n+++\n\n日本語のトップ。\n',
    })

    await run_build({ dir: root })

    const index_html = await readFile(
      join(root, 'dist', 'index.html'),
      'utf8',
    )
    const about_html = await readFile(
      join(root, 'dist', 'about.html'),
      'utf8',
    )
    const ja_html = await readFile(join(root, 'dist', 'ja.html'), 'utf8')

    expect(index_html).toContain('<html lang="en">')
    expect(index_html).toContain('Hello Prophecy')
    expect(index_html).toContain('Minimal docs')
    expect(index_html).toContain('Zero-code')
    expect(about_html).toContain('About page')
    expect(about_html).toContain('About this site.')
    expect(ja_html).toContain('<html lang="ja">')
    expect(ja_html).toContain('こんにちは')
  }, 30_000)

  it('overlays site routes, relative imports, and custom markdown views cleanly', async () => {
    const root = await make_site({
      'prophecy.toml': `prophecy = 1\n\n[site]\nid = "overlay"\ntitle = "Overlay"\n`,
      'content/en/index.md': '+++\ntitle = "Home"\n+++\n\nMarkdown home.\n',
      'content/en/notes.md':
        '+++\ntitle = "Notes"\nbadge = "draft-note"\n+++\n\nFallback markdown.\n',
      'src/lib/banner.ts':
        'export const BANNER = "Custom Landing Banner"\n',
      'src/routes/+page.svelte':
        '<script>import { BANNER } from "../lib/banner.ts"</script><h1>{BANNER}</h1>\n',
      'src/routes/+page.ts': 'export const prerender = true\n',
      'src/routes/[...path]/+page.svelte':
        '<script>let { data } = $props()</script><article data-slug={data.slug} data-badge={data.frontmatter.badge}><h1>{data.title} · {data.siteTitle}</h1></article>\n',
    })

    await run_build({ dir: root })

    const index_html = await readFile(
      join(root, 'build', 'index.html'),
      'utf8',
    )
    const notes_html = await readFile(
      join(root, 'build', 'notes.html'),
      'utf8',
    )

    expect(index_html).toContain('Custom Landing Banner')
    expect(notes_html).toContain('data-slug="notes"')
    expect(notes_html).toContain('data-badge="draft-note"')
    expect(notes_html).toContain('Notes · Overlay')
  }, 30_000)

  it('re-syncs atomic-saved overrides and restores built-in defaults on delete', async () => {
    const root = await make_site({
      'prophecy.toml': `prophecy = 1\n\n[site]\nid = "sync"\ntitle = "Sync"\n`,
      'src/app.html': '<html><body>v1 %sveltekit.body%</body></html>\n',
    })

    await prepare_workspace(root)
    const app_html = join(root, '.prophecy', 'app', 'app.html')

    expect(await readFile(app_html, 'utf8')).toContain('v1')

    // Simulate an atomic-save editor replacing src/app.html with a new inode.
    const tmp = join(root, 'src', 'app.html.tmp')

    await writeFile(tmp, '<html><body>v2 %sveltekit.body%</body></html>\n')
    await rename(tmp, join(root, 'src', 'app.html'))
    await sync_workspace_file(root, 'app.html')

    expect(await readFile(app_html, 'utf8')).toContain('v2')

    // Deleting the site override restores Prophecy's built-in app.html.
    await rm(join(root, 'src', 'app.html'))
    await sync_workspace_file(root, 'app.html')

    expect(await readFile(app_html, 'utf8')).toContain('%prophecy.lang%')
  })

  it('keeps Vite cache inside .prophecy instead of leaking .vite at site root', async () => {
    const root = await make_site({
      'prophecy.toml': `prophecy = 1\n\n[site]\nid = "cache"\ntitle = "Cache"\n`,
      'content/en/index.md': '+++\ntitle = "Home"\n+++\n\nHello.\n',
    })

    await prepare_workspace(root)
    const config = await resolve_vite_config({ dir: root })

    expect(config.cacheDir).toBe(
      join(await realpath(root), '.prophecy', 'vite'),
    )
  })

  it('builds a progressive flat single-locale site and emits co-located content assets', async () => {
    const root = await make_site({
      'prophecy.toml': `prophecy = 1\n\n[site]\nid = "flat"\ntitle = "Flat"\n\n[build]\nout = "dist"\n`,
      'content/index.md':
        '+++\ntitle = "Flat Home"\n+++\n\n# Flat Home\n\n![Arch](/guides/arch.svg)\n',
      'content/guides/arch.svg':
        '<svg xmlns="http://www.w3.org/2000/svg"></svg>',
    })

    await run_build({ dir: root })

    const html = await readFile(join(root, 'dist', 'index.html'), 'utf8')
    const svg = await readFile(
      join(root, 'dist', 'guides', 'arch.svg'),
      'utf8',
    )

    expect(html).toContain('Flat Home')
    expect(svg).toContain('<svg')
  }, 30_000)

  it('replaces broken @sveltejs/kit symlinks and links kit even for custom config adapters', async () => {
    const root = await make_site({
      'prophecy.toml':
        'prophecy = 1\n\n[site]\nid = "kit"\ntitle = "Kit"\n',
    })
    const kit_link = join(root, 'node_modules', '@sveltejs', 'kit')

    await mkdir(join(root, 'node_modules', '@sveltejs'), {
      recursive: true,
    })
    await symlink('/nonexistent/broken/sveltekit-target', kit_link, 'dir')

    await ensure_kit_link(root)
    expect(existsSync(join(kit_link, 'package.json'))).toBe(true)

    const custom_root = await make_site({
      'prophecy.toml': 'prophecy = 1\n\n[site]\nid = "c"\ntitle = "C"\n',
    })
    const custom_adapter = { name: 'custom-test', adapt() {} }

    expect(
      await resolve_adapter(custom_root, 'static', 'build', custom_adapter),
    ).toBe(custom_adapter)
    expect(
      existsSync(
        join(
          custom_root,
          'node_modules',
          '@sveltejs',
          'kit',
          'package.json',
        ),
      ),
    ).toBe(true)
  })

  it('preserves hooks.js extension and does not create orphan hooks.client copies in .prophecy/app', async () => {
    const root = await make_site({
      'prophecy.toml':
        'prophecy = 1\n\n[site]\nid = "hooks"\ntitle = "Hooks"\n',
      'src/hooks.js': 'export const reroute = ({ url }) => url.pathname\n',
      'src/hooks.client.ts': 'export const handleError = () => {}\n',
    })
    const files = await prepare_workspace(root)

    expect(files.hooks.universal).toBe(join('.prophecy', 'app', 'hooks.js'))
    expect(files.hooks.client).toBe(join('src', 'hooks.client.ts'))
    expect(existsSync(join(root, '.prophecy', 'app', 'hooks.js'))).toBe(
      true,
    )
    expect(existsSync(join(root, '.prophecy', 'app', 'hooks.ts'))).toBe(
      false,
    )
    expect(
      existsSync(join(root, '.prophecy', 'app', 'hooks.client.ts')),
    ).toBe(false)

    await rm(join(root, 'src', 'hooks.js'))
    await sync_workspace_file(root, 'hooks.js')
    const restored = await workspace_files(root)

    expect(restored.hooks.universal).toBe(
      join('.prophecy', 'app', 'hooks.ts'),
    )
  })

  it('passes site.origin to SvelteKit paths.origin when configured', async () => {
    const root = await make_site({
      'prophecy.toml': `prophecy = 1

[site]
id = "origin"
title = "Origin"
origin = "https://docs.ekesti.dev/"
`,
      'content/index.md': '# Origin\n',
    })
    const files = await prepare_workspace(root)
    const kit = build_kit_config(
      await resolve_adapter(root, 'static', 'build'),
      files,
      ['/'],
      'https://docs.ekesti.dev/',
    )

    expect(kit.paths).toEqual({ origin: 'https://docs.ekesti.dev' })
  })
})

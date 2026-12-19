import { describe, expect, it } from 'bun:test'
import { readFile, realpath, rename, rm, writeFile } from 'node:fs/promises'
import { join } from 'node:path'

import { resolve_vite_config, run_build } from '#src/engine/run.ts'
import {
  prepare_workspace,
  sync_workspace_file,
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
})

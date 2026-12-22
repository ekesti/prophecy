import { describe, expect, it } from 'bun:test'
import { mkdtemp } from 'node:fs/promises'
import { tmpdir } from 'node:os'
import { join } from 'node:path'

import { make_site, MINIMAL, MULTI } from './site'

const CLI = new URL('../src/cli.ts', import.meta.url).pathname

async function run(...args: string[]) {
  const child = Bun.spawn(['bun', CLI, ...args], {
    stdout: 'pipe',
    stderr: 'pipe',
  })
  const [stdout, stderr, code] = await Promise.all([
    new Response(child.stdout).text(),
    new Response(child.stderr).text(),
    child.exited,
  ])

  return { stdout, stderr, code }
}

describe('prophecy check', () => {
  it('passes a valid site and reports coverage', async () => {
    const root = await make_site({
      'prophecy.toml': MULTI,
      'content/en/index.md': '+++\ntitle = "Home"\n+++\n# Home\n',
      'content/ja/index.md': '+++\ntitle = "ホーム"\n+++\n# ホーム\n',
    })
    const { stdout, code } = await run('check', root, '--coverage')

    expect(code).toBe(0)
    expect(stdout).toContain('ja  1/1  100%')
    expect(stdout).toContain('zh-Hans  0/1  0%')
    expect(stdout).toContain('Site is valid')
  })

  it('fails on errors and names the file', async () => {
    const root = await make_site({
      'prophecy.toml': MULTI,
      'content/en/01-install.md': '',
      'content/ja/02-install.md': '',
    })
    const { stderr, code } = await run('check', root)

    expect(code).toBe(1)
    expect(stderr).toContain('error content/ja/02-install.md')
  })

  it('fails on warnings only with --strict', async () => {
    const root = await make_site({
      'prophecy.toml': MULTI,
      'content/en/index.md': '---\ntitle: Old\n---\n',
    })

    expect((await run('check', root)).code).toBe(0)
    expect((await run('check', root, '--strict')).code).toBe(1)
  })

  it('supports --config with a non-default spec file name', async () => {
    const root = await make_site({
      'custom.toml': `${MINIMAL}preset = "docs"\n`,
      'content/index.md': '+++\ntitle = "Custom"\n+++\n# Custom\n',
    })
    const { stdout, code } = await run(
      'check',
      root,
      '--config',
      'custom.toml',
    )

    expect(code).toBe(0)
    expect(stdout).toContain('Site is valid')
  })

  it('catches broken links, anchors, missing assets, invalid MDC, and invalid mermaid', async () => {
    const root = await make_site({
      'prophecy.toml': `${MINIMAL}preset = "docs"\nicon = "/missing-icon.svg"\n[[nav]]\nto = "/nope"\nlabel = "Nope"\n`,
      'content/index.md': `+++
title = "Home"
prev = "missing-prev"
image = "/missing-og.png"
+++

# Home

See [missing md](./ghost.md), [bad anchor](#no-such-heading), and [bad root](/unknown-page).
![Broken](./missing-diagram.png)
![Valid](./ok.svg)

::callout{type="bogus"}
Invalid type
::

::param-field
Missing name
::

::unknown-widget
Not registered
::

\`\`\`mermaid
not-a-valid-diagram ???
\`\`\`
`,
      'content/ok.svg': '<svg></svg>',
    })

    const { stderr, code } = await run('check', root)

    expect(code).toBe(1)
    expect(stderr).toContain('Broken link "./ghost.md"')
    expect(stderr).toContain('Broken anchor "#no-such-heading"')
    expect(stderr).toContain('Broken internal link "/unknown-page"')
    expect(stderr).toContain('Broken internal link "/nope"')
    expect(stderr).toContain('Broken prev target "missing-prev"')
    expect(stderr).toContain('Asset not found: "/missing-icon.svg"')
    expect(stderr).toContain('Asset not found: "/missing-og.png"')
    expect(stderr).toContain('Asset not found: "./missing-diagram.png"')
    expect(stderr).not.toContain('./ok.svg')
    expect(stderr).toContain('Unknown ::callout type "bogus"')
    expect(stderr).toContain(
      '::param-field requires a non-empty "name" prop',
    )
    expect(stderr).toContain('Unknown MDC component "::unknown-widget"')
    expect(stderr).toContain('Invalid Mermaid diagram')
  })

  it('validates fenced lineform blocks and reports diagnostics with fix suggestions', async () => {
    const valid_root = await make_site({
      'prophecy.toml': `${MINIMAL}preset = "docs"\n`,
      'content/index.md': [
        '+++',
        'title = "Diagrams"',
        '+++',
        '',
        '# Diagrams',
        '',
        '```lineform sketch',
        'row {',
        '  a: box "A"',
        '  b: box "B"',
        '}',
        'a -> b',
        '```',
      ].join('\n'),
    })
    const ok = await run('check', valid_root, '--strict')

    expect(ok.code).toBe(0)
    expect(ok.stdout).toContain('Site is valid')

    const broken_root = await make_site({
      'prophecy.toml': `${MINIMAL}preset = "docs"\n`,
      'content/index.md': [
        '+++',
        'title = "Broken Diagram"',
        '+++',
        '',
        '# Broken Diagram',
        '',
        '```lineform',
        '@variant technicl',
        'row {',
        '  api: box "API"',
        '}',
        'api -> db',
        '```',
      ].join('\n'),
    })
    const bad = await run('check', broken_root)

    expect(bad.code).toBe(1)
    expect(bad.stderr).toContain('Invalid Lineform diagram')
    expect(bad.stderr).toContain('LF1012')
    expect(bad.stderr).toContain("did you mean 'technical'?")
    expect(bad.stderr).toContain('fix:')
    expect(bad.stderr).toContain('--> 1:10')

    const raw_root = await make_site({
      'prophecy.toml': `${MINIMAL}preset = "docs"\n`,
      'content/index.md': [
        '+++',
        'title = "Raw Examples"',
        '+++',
        '',
        '# Raw Examples',
        '',
        ':::code-group',
        '',
        '```lineform [broken.lf]',
        '@variant technicl',
        '```',
        '',
        '```mermaid [broken.mmd]',
        'not-a-valid-diagram ???',
        '```',
        '',
        ':::',
        '',
        '```lineform raw',
        '@variant technicl',
        '```',
        '',
        '```mermaid raw',
        'not-a-valid-diagram ???',
        '```',
      ].join('\n'),
    })
    const raw_ok = await run('check', raw_root, '--strict')

    expect(raw_ok.code).toBe(0)
    expect(raw_ok.stdout).toContain('Site is valid')
  })
})

describe('prophecy init', () => {
  it('scaffolds a minimal zero-TS site that immediately passes prophecy check', async () => {
    const target = join(
      await mkdtemp(join(tmpdir(), 'prophecy-init-')),
      'my-docs',
    )
    const created = await run('init', target, '--title', 'My Docs')

    expect(created.code).toBe(0)
    expect(created.stdout).toContain('created prophecy.toml')
    expect(created.stdout).toContain('created content/index.md')
    expect(created.stdout).toContain('created package.json')

    const checked = await run('check', target)

    expect(checked.code).toBe(0)
    expect(checked.stdout).toContain('Site is valid')

    const second = await run('init', target)

    expect(second.code).toBe(1)
    expect(second.stderr).toContain('already exists')
  })
})

import { describe, expect, it } from 'bun:test'

import { make_site, MULTI } from '#test/site.ts'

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
})

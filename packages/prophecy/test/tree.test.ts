import { describe, expect, it } from 'bun:test'

import { build_tree } from '#src/content/tree.ts'
import type { NavNode } from '#src/content/tree.ts'
import { resolve_site } from '#src/resolve.ts'

import { make_site, messages, MINIMAL } from './site.ts'

function names(node: NavNode): unknown[] {
  return node.children.map((child) =>
    child.children.length > 0 ? [child.name, names(child)] : child.name,
  )
}

const KEYS = [
  'guide/index',
  'guide/02-install',
  'guide/01-welcome',
  'guide/faq',
  'guide/03-basics/index',
  'guide/03-basics/02-blocks',
  'guide/03-basics/01-sheets',
]

describe('build_tree', () => {
  it('orders by prefix, then name, with unprefixed entries last', () => {
    expect(names(build_tree('guide', KEYS))).toEqual([
      'welcome',
      'install',
      ['basics', ['sheets', 'blocks']],
      'faq',
    ])
  })

  it('puts order lists first and the rest after', () => {
    const tree = build_tree('guide', KEYS, {
      '.': ['faq', 'basics'],
      'basics': ['blocks'],
    })

    expect(names(tree)).toEqual([
      'faq',
      ['basics', ['blocks', 'sheets']],
      'welcome',
      'install',
    ])
  })

  it('keeps slugs and the folder index key', () => {
    const tree = build_tree('guide', KEYS)
    const basics = tree.children.find(({ name }) => name === 'basics')

    expect(tree.key).toBe('guide/index')
    expect(basics?.slug).toBe('guide/basics')
    expect(basics?.key).toBe('guide/03-basics/index')
    expect(basics?.children[0]?.slug).toBe('guide/basics/sheets')
  })

  it('uses README as folder index when index is absent and prefers index over README', () => {
    const readme_tree = build_tree('docs', [
      'docs/README',
      'docs/getting-started/README',
      'docs/getting-started/quickstart',
    ])
    const section = readme_tree.children.find(
      ({ name }) => name === 'getting-started',
    )

    expect(readme_tree.key).toBe('docs/README')
    expect(section?.key).toBe('docs/getting-started/README')
    expect(section?.children.map(({ name }) => name)).toEqual([
      'quickstart',
    ])

    const both_tree = build_tree('docs', ['docs/README', 'docs/index'])

    expect(both_tree.key).toBe('docs/index')
  })
})

describe('order lists', () => {
  async function diagnose(order: string) {
    const root = await make_site({
      'prophecy.toml': MINIMAL,
      'content/guide.toml': `preset = "docs"\n[order]\n${order}\n`,
      'content/en/guide/01-welcome.md': '',
      'content/en/guide/02-install.md': '',
      'content/en/guide/basics/sheets.md': '',
    })

    return (await resolve_site(root)).diagnostics
  }

  it('accepts lists that match', async () => {
    expect(
      await diagnose('"." = ["welcome", "basics"]\n"basics" = ["sheets"]'),
    ).toEqual([])
  })

  it('reports names and folders that do not exist', async () => {
    const diagnostics = await diagnose(
      '"." = ["welcome", "setup", "welcome"]\n"advanced" = ["x"]',
    )

    expect(messages(diagnostics)).toEqual([
      '"setup" matches no entry',
      '"welcome" is listed twice',
      'No folder "advanced" in this collection',
    ])
    expect(diagnostics[0]).toMatchObject({
      file: 'content/guide.toml',
      path: 'order."."',
    })
  })

  it('warns when prefixes contradict the list', async () => {
    const diagnostics = await diagnose('"." = ["install", "welcome"]')

    expect(diagnostics).toMatchObject([
      {
        level: 'warn',
        message: 'File prefixes order these entries differently',
      },
    ])
  })

  it('locates inline order lists in prophecy.toml', async () => {
    const root = await make_site({
      'prophecy.toml': `${MINIMAL}[collections.guide]\npreset = "docs"\norder = { "." = ["nope"] }\n`,
      'content/en/guide/welcome.md': '',
    })
    const { diagnostics } = await resolve_site(root)

    expect(diagnostics).toMatchObject([
      { file: 'prophecy.toml', path: 'collections.guide.order."."' },
    ])
  })

  it('accepts divider markers in order lists without flagging unknown entries', async () => {
    const diagnostics = await diagnose(
      '"." = ["---Getting Started---", "welcome", "------", "install", "------", "basics"]',
    )

    expect(diagnostics).toEqual([])
  })
})

import { existsSync } from 'node:fs'
import { mkdir, writeFile } from 'node:fs/promises'
import { basename, join, resolve as resolve_path } from 'node:path'

import { cmd } from 'vertin'

export interface InitSiteOptions {
  readonly title?: string
  readonly force?: boolean
}

export interface InitSiteResult {
  readonly root: string
  readonly created: readonly string[]
}

function to_site_id(name: string): string {
  const slug = name
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-+|-+$/g, '')

  return slug || 'site'
}

function to_site_title(id: string): string {
  return id
    .split('-')
    .filter(Boolean)
    .map((part) => `${part[0]?.toUpperCase() ?? ''}${part.slice(1)}`)
    .join(' ')
}

function render_spec(id: string, title: string): string {
  return `#:schema ./node_modules/@ekesti/prophecy/schema/prophecy.schema.json
prophecy = 1

[site]
id = ${JSON.stringify(id)}
title = ${JSON.stringify(title)}
description = ${JSON.stringify(`${title} documentation.`)}
preset = "docs"

[theme]
scheme = "auto"
`
}

function render_index_md(title: string): string {
  return `+++
title = ${JSON.stringify(title)}
description = ${JSON.stringify(`Welcome to ${title}.`)}
+++

# ${title}

Edit \`content/index.md\` to start writing your site.
`
}

function render_package_json(id: string): string {
  return `${JSON.stringify(
    {
      name: id,
      private: true,
      type: 'module',
      scripts: {
        dev: 'prophecy dev',
        build: 'prophecy build',
        preview: 'prophecy preview',
        check: 'prophecy check',
      },
      dependencies: {
        '@ekesti/prophecy': '^0.2.0',
      },
    },
    null,
    2,
  )}\n`
}

function resolve_site_title(raw: string | undefined, id: string): string {
  const trimmed = raw?.trim()

  return trimmed && trimmed.length > 0 ? trimmed : to_site_title(id)
}

async function write_scaffold_file(
  root: string,
  rel: string,
  content: string,
  force: boolean,
): Promise<string | undefined> {
  const target = join(root, rel)

  if (existsSync(target) && !force) return undefined
  await writeFile(target, content)
  return rel
}

/**
 * Scaffolds a minimal zero-TS Prophecy 0.2 site (`prophecy.toml`,
 * `content/index.md`, and `package.json`).
 */
export async function init_site(
  dir: string,
  options: InitSiteOptions = {},
): Promise<InitSiteResult> {
  const root = resolve_path(dir)
  const force = options.force === true

  if (existsSync(join(root, 'prophecy.toml')) && !force) {
    throw new Error(
      `prophecy.toml already exists in ${root}; pass --force to overwrite`,
    )
  }

  const id = to_site_id(basename(root))
  const title = resolve_site_title(options.title, id)

  await mkdir(join(root, 'content'), { recursive: true })
  const written = await Promise.all([
    write_scaffold_file(
      root,
      'prophecy.toml',
      render_spec(id, title),
      true,
    ),
    write_scaffold_file(
      root,
      'content/index.md',
      render_index_md(title),
      force,
    ),
    write_scaffold_file(
      root,
      'package.json',
      render_package_json(id),
      force,
    ),
  ])

  return {
    root,
    created: written.filter((file): file is string => file !== undefined),
  }
}

export const init = cmd(
  {
    desc: 'Scaffold a minimal zero-TS Prophecy site',
    examples: ['prophecy init', 'prophecy init docs --title "My Docs"'],
    args: {
      dir: {
        fallback: '.',
        desc: 'Target directory for the new site',
      },
    },
    flags: {
      title: {
        desc: 'Site title (defaults to directory name)',
      },
      force: {
        resolver: Boolean,
        fallback: false,
        desc: 'Overwrite existing scaffold files',
      },
    },
  },
  async (ctx) => {
    const result = await init_site(ctx.args.dir, {
      title: ctx.flags.title,
      force: ctx.flags.force,
    })

    for (const file of result.created) {
      console.log(`created ${file}`)
    }
    console.log('Run `bun install && bun run dev` to start.')
  },
)

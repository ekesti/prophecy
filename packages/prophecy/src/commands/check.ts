import { readFile } from 'node:fs/promises'

import { parseMarkdown } from 'comark'
import toml from 'comark-toml'
import { cmd } from 'vertin'

import { error } from '#src/diagnostics.ts'
import type { Diagnostic } from '#src/diagnostics.ts'
import { project } from '#src/options.ts'
import { coverage, resolve_site } from '#src/resolve.ts'
import type { Site } from '#src/resolve.ts'

function describe(reason: unknown): string {
  return reason instanceof Error ? reason.message : String(reason)
}

/**
 * Parses every entry body; frontmatter was already read by the resolver.
 */
async function parse_bodies(site: Site): Promise<Diagnostic[]> {
  const entries = [...site.entries.values()].flatMap((slugs) => [
    ...slugs.values(),
  ])
  const results = await Promise.allSettled(
    entries.map(async ({ absolute }) =>
      // Authored content must fail loudly, never be healed.
      parseMarkdown(await readFile(absolute, 'utf8'), {
        autoClose: false,
        plugins: [toml()],
      }),
    ),
  )

  return results.flatMap((result, index) =>
    result.status === 'rejected'
      ? [error(describe(result.reason), { file: entries[index]?.file })]
      : [],
  )
}

function indent(text: string): string {
  return text
    .split('\n')
    .map((line) => `  ${line}`.trimEnd())
    .join('\n')
}

function render(diagnostic: Diagnostic): string {
  const { level, message, file, path } = diagnostic
  const location = [file, path && `(${path})`].filter(Boolean).join(' ')

  return `${level} ${location}\n${indent(message)}`
}

function print_coverage(site: Site): void {
  for (const { locale, translated, total, missing } of coverage(site)) {
    const percent =
      total === 0 ? 100 : Math.round((translated / total) * 100)

    console.log(`${locale}  ${translated}/${total}  ${percent}%`)
    for (const slug of missing) console.log(`  missing /${slug}`)
  }
}

interface _Report {
  readonly coverage: boolean
  readonly strict: boolean
}

function report(
  site: Site | undefined,
  diagnostics: readonly Diagnostic[],
  options: _Report,
): number {
  for (const diagnostic of diagnostics) console.error(render(diagnostic))
  if (site && options.coverage) print_coverage(site)

  return diagnostics.filter(
    ({ level }) => level === 'error' || options.strict,
  ).length
}

export const check = cmd(
  {
    desc: 'Validate the spec, content identity, order and every entry',
    examples: [
      'prophecy check',
      'prophecy check docs --coverage',
      'prophecy check --strict',
    ],
    use: [project],
    flags: {
      coverage: {
        resolver: Boolean,
        fallback: false,
        desc: 'Report translation progress per locale',
      },
      strict: {
        resolver: Boolean,
        fallback: false,
        desc: 'Fail on warnings too',
      },
      drafts: {
        resolver: Boolean,
        fallback: true,
        desc: 'Include entries marked draft',
      },
    },
  },
  async (ctx) => {
    const { site, diagnostics: found } = await resolve_site(ctx.args.dir, {
      config: ctx.flags.config,
      drafts: ctx.flags.drafts,
    })
    const diagnostics = [
      ...found,
      ...(site ? await parse_bodies(site) : []),
    ]

    const failing = report(site, diagnostics, ctx.flags)

    if (failing > 0) throw new Error(`${failing} problem(s) found`)

    console.log('Site is valid')
  },
)

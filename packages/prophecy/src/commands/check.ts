import { readFile } from 'node:fs/promises'

import { parseMarkdown } from 'comark'
import toml from 'comark-toml'
import { cmd } from 'vertin'

import { check_data_refs, collect_site_data } from '#src/data/collect.ts'
import { data_coverage } from '#src/data/resolve.ts'
import { error, format_diagnostic } from '#src/diagnostics.ts'
import type { Diagnostic } from '#src/diagnostics.ts'
import { project } from '#src/options.ts'
import { coverage, resolve_site } from '#src/resolve.ts'
import type { Site } from '#src/resolve.ts'
import {
  check_strings,
  collect_site_strings,
  string_coverage,
} from '#src/strings/collect.ts'
import type { DeclaredString } from '#src/strings/collect.ts'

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

function print_data_coverage(site: Site): void {
  for (const { locale, translated, total, missing } of data_coverage(
    site,
  )) {
    if (total === 0) continue
    const percent = Math.round((translated / total) * 100)

    console.log(`data ${locale}  ${translated}/${total}  ${percent}%`)
    for (const key of missing) console.log(`  missing _data/${key}.toml`)
  }
}

function print_string_coverage(
  site: Site,
  declared: readonly DeclaredString[],
): void {
  for (const { locale, translated, total, missing } of string_coverage(
    site,
    declared,
  )) {
    const percent = Math.round((translated / total) * 100)

    console.log(`strings ${locale}  ${translated}/${total}  ${percent}%`)
    for (const key of missing) console.log(`  missing ${key}`)
  }
}

function print_coverage(
  site: Site,
  declared: readonly DeclaredString[],
): void {
  for (const { locale, translated, total, missing } of coverage(site)) {
    const percent =
      total === 0 ? 100 : Math.round((translated / total) * 100)

    console.log(`${locale}  ${translated}/${total}  ${percent}%`)
    for (const slug of missing) console.log(`  missing /${slug}`)
  }
  print_data_coverage(site)
  print_string_coverage(site, declared)
}

interface _Report {
  readonly coverage: boolean
  readonly strict: boolean
}

function report(
  site: Site | undefined,
  declared: readonly DeclaredString[],
  diagnostics: readonly Diagnostic[],
  options: _Report,
): number {
  for (const diagnostic of diagnostics) {
    console.error(format_diagnostic(diagnostic))
  }
  if (site && options.coverage) print_coverage(site, declared)

  return diagnostics.filter(
    ({ level }) => level === 'error' || options.strict,
  ).length
}

async function check_site(site: Site): Promise<{
  readonly declared: DeclaredString[]
  readonly diagnostics: Diagnostic[]
}> {
  const [declared, data_refs, body_issues] = await Promise.all([
    collect_site_strings(site.root),
    collect_site_data(site.root),
    parse_bodies(site),
  ])

  return {
    declared,
    diagnostics: [
      ...check_strings(site, declared),
      ...check_data_refs(site, data_refs),
      ...body_issues,
    ],
  }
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
    const extra = site
      ? await check_site(site)
      : { declared: [], diagnostics: [] }
    const failing = report(
      site,
      extra.declared,
      [...found, ...extra.diagnostics],
      ctx.flags,
    )

    if (failing > 0) throw new Error(`${failing} problem(s) found`)

    console.log('Site is valid')
  },
)

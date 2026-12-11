import { relative } from 'node:path'

import { parseMarkdown } from 'comark'
import toml from 'comark-toml'
import { cmd } from 'vertin'

import { project } from '#src/options.ts'
import { locate, read_spec } from '#src/project.ts'

interface _Problem {
  readonly file: string
  readonly reason: string
}

function describe(reason: unknown): string {
  return reason instanceof Error ? reason.message : String(reason)
}

async function check_content(
  root: string,
  content: string,
): Promise<_Problem[]> {
  const files = await Array.fromAsync(
    new Bun.Glob('**/*.md').scan({ cwd: content, absolute: true }),
  )
  const results = await Promise.allSettled(
    files.map(async (file) =>
      // Authored content must fail loudly, never be healed.
      parseMarkdown(await Bun.file(file).text(), {
        autoClose: false,
        plugins: [toml()],
      }),
    ),
  )

  return results.flatMap((result, index) =>
    result.status === 'rejected'
      ? [
          {
            file: relative(root, files[index] ?? ''),
            reason: describe(result.reason),
          },
        ]
      : [],
  )
}

export const check = cmd(
  {
    desc: 'Validate the spec and parse every content file',
    examples: ['prophecy check', 'prophecy check docs --config site.toml'],
    use: [project],
  },
  async (ctx) => {
    const site = locate(ctx.args.dir, ctx.flags.config)

    await read_spec(site)

    const problems = await check_content(site.root, site.content)

    for (const { file, reason } of problems) {
      const indented = reason
        .split('\n')
        .map((line) => `  ${line}`.trimEnd())
        .join('\n')

      console.error(`${file}\n${indented}`)
    }

    if (problems.length > 0) {
      throw new Error(`${problems.length} content file(s) failed to parse`)
    }

    console.log('Spec and content are valid')
  },
)

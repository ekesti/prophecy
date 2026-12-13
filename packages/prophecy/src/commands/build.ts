import { cmd } from 'vertin'

import { run_build } from '#src/engine/run.ts'
import { project } from '#src/options.ts'

export const build = cmd(
  {
    desc: 'Build the site with the configured adapter',
    examples: ['prophecy build', 'prophecy build docs --out dist'],
    use: [project],
    flags: {
      out: {
        desc: 'Output folder for static builds, relative to the site root',
      },
    },
  },
  async (ctx) => {
    await run_build({
      dir: ctx.args.dir,
      config: ctx.flags.config,
      out: ctx.flags.out,
    })
  },
)

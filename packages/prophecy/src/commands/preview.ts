import { cmd } from 'vertin'

import { run_preview } from '#src/engine/run.ts'
import { project, server } from '#src/options.ts'

export const preview = cmd(
  {
    desc: 'Serve the last build as it will be deployed',
    examples: ['prophecy preview', 'prophecy preview docs --port 5000'],
    use: [project, server],
  },
  async (ctx) => {
    await run_preview({
      dir: ctx.args.dir,
      config: ctx.flags.config,
      port: ctx.flags.port,
      host: ctx.flags.host,
      open: ctx.flags.open,
    })
  },
)

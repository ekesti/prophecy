import { cmd } from 'vertin'

import { run_dev } from '#src/engine/run'
import { project, server } from '#src/options'

export const dev = cmd(
  {
    desc: 'Serve the site with live reload',
    examples: ['prophecy dev', 'prophecy dev docs --port 5000 --open'],
    use: [project, server],
  },
  async (ctx) => {
    await run_dev({
      dir: ctx.args.dir,
      config: ctx.flags.config,
      port: ctx.flags.port,
      host: ctx.flags.host,
      open: ctx.flags.open,
    })
  },
)

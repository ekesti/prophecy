import { cmd } from 'vertin'

import { run_sync } from '../engine/run'
import { project } from '../options'

export const sync = cmd(
  {
    desc: 'Sync generated app shell and TypeScript definitions',
    examples: ['prophecy sync', 'prophecy sync docs'],
    use: [project],
  },
  async (ctx) => {
    await run_sync({
      dir: ctx.args.dir,
      config: ctx.flags.config,
    })
  },
)

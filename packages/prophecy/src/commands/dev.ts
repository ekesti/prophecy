import { cmd } from 'vertin'

import { project, server } from '#src/options.ts'

export const dev = cmd(
  {
    desc: 'Serve the site with live reload',
    examples: ['prophecy dev', 'prophecy dev docs --port 5000 --open'],
    use: [project, server],
  },
  () => {
    throw new Error('dev is not implemented yet')
  },
)

import { cmd } from 'vertin'

import { project, server } from '#src/options.ts'

export const preview = cmd(
  {
    desc: 'Serve the last build as it will be deployed',
    examples: ['prophecy preview', 'prophecy preview docs --port 5000'],
    use: [project, server],
  },
  () => {
    throw new Error('preview is not implemented yet')
  },
)

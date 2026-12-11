import { cmd } from 'vertin'

import { project } from '#src/options.ts'

export const build = cmd(
  {
    desc: 'Prerender the site into static files',
    examples: ['prophecy build', 'prophecy build docs --out dist'],
    use: [project],
    flags: {
      out: {
        fallback: 'build',
        desc: 'Output folder, relative to the site root',
      },
    },
  },
  () => {
    throw new Error('build is not implemented yet')
  },
)

import { check, snippet } from 'vertin'

/**
 * Locates the site: its root folder and its spec file.
 */
export const project = snippet({
  args: {
    dir: {
      fallback: '.',
      desc: 'Site root, the folder holding the spec and content',
    },
  },
  flags: {
    config: {
      alias: 'c',
      fallback: 'prophecy.toml',
      desc: 'Spec file, relative to the site root',
    },
  },
})

/**
 * Binds a local server for dev and preview.
 */
export const server = snippet({
  flags: {
    port: {
      alias: 'p',
      resolver: Number,
      fallback: 4179,
      desc: 'Listening port',
      check: check<number>(
        ({ value }) =>
          (Number.isInteger(value) && value > 0 && value < 65_536) ||
          'Port must be an integer from 1 to 65535',
      ),
    },
    host: {
      desc: 'Bind address; pass 0.0.0.0 to expose on the network',
    },
    open: {
      alias: 'o',
      resolver: Boolean,
      fallback: false,
      desc: 'Open the site in a browser once ready',
    },
  },
})

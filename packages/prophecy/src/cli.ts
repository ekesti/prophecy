#!/usr/bin/env node
import { app } from 'vertin'

import manifest from '../package.json' with { type: 'json' }
import { build } from './commands/build'
import { check } from './commands/check'
import { dev } from './commands/dev'
import { init } from './commands/init'
import { preview } from './commands/preview'
import { sync } from './commands/sync'

await app({
  name: 'prophecy',
  ver: manifest.version,
  desc: 'Build multilingual sites and documentation from TOML and Markdown',
  sub: { init, dev, build, preview, sync, check },
}).run()

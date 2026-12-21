#!/usr/bin/env node
import { app } from 'vertin'

import { build } from '#src/commands/build'
import { check } from '#src/commands/check'
import { dev } from '#src/commands/dev'
import { init } from '#src/commands/init'
import { preview } from '#src/commands/preview'
import { sync } from '#src/commands/sync'

import manifest from '../package.json' with { type: 'json' }

await app({
  name: 'prophecy',
  ver: manifest.version,
  desc: 'Build multilingual sites and documentation from TOML and Markdown',
  sub: { init, dev, build, preview, sync, check },
}).run()

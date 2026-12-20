#!/usr/bin/env bun
import { app } from 'vertin'

import { build } from '#src/commands/build.ts'
import { check } from '#src/commands/check.ts'
import { dev } from '#src/commands/dev.ts'
import { init } from '#src/commands/init.ts'
import { preview } from '#src/commands/preview.ts'
import { sync } from '#src/commands/sync.ts'

import manifest from '../package.json' with { type: 'json' }

await app({
  name: 'prophecy',
  ver: manifest.version,
  desc: 'Build multilingual sites and documentation from TOML and Markdown',
  sub: { init, dev, build, preview, sync, check },
}).run()

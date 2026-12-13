#!/usr/bin/env bun
import { app } from 'vertin'

import { build } from '#src/commands/build.ts'
import { check } from '#src/commands/check.ts'
import { dev } from '#src/commands/dev.ts'
import { preview } from '#src/commands/preview.ts'
import { sync } from '#src/commands/sync.ts'

import manifest from '../package.json' with { type: 'json' }

await app({
  name: 'prophecy',
  ver: manifest.version,
  desc: 'Build Ekesti sites from a spec and a content folder',
  sub: { dev, build, preview, sync, check },
}).run()

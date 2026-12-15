import { cp, mkdir, rm, writeFile } from 'node:fs/promises'
import { join, resolve } from 'node:path'

import plugin from '../../comark-toml/package.json' with { type: 'json' }
import manifest from '../package.json' with { type: 'json' }

const root = resolve(import.meta.dir, '..')
const dist = join(root, 'dist')
const vendor = join(dist, 'vendor/comark-toml')
const vendored = {
  type: plugin.type,
  imports: { '#src/*': plugin.imports['#src/*'] },
}
const {
  private: _private,
  scripts: _scripts,
  dependencies,
  ...metadata
} = manifest
const { 'comark-toml': _workspace, ...runtime } = dependencies
const published = {
  ...metadata,
  imports: {
    '#src/*': manifest.imports['#src/*'],
    '#toml': './vendor/comark-toml/src/index.ts',
  },
  dependencies: { ...plugin.dependencies, ...runtime },
}

await rm(dist, { recursive: true, force: true })
await mkdir(vendor, { recursive: true })
await Promise.all([
  ...['src', 'app', 'schema', 'virtual.d.ts', 'README.md'].map((path) =>
    cp(join(root, path), join(dist, path), { recursive: true }),
  ),
  ...['src', 'LICENSE'].map((path) =>
    cp(join(root, '../comark-toml', path), join(vendor, path), {
      recursive: true,
    }),
  ),
  cp(join(root, '../../LICENSE'), join(dist, 'LICENSE')),
  writeFile(
    join(dist, 'package.json'),
    `${JSON.stringify(published, null, 2)}\n`,
  ),
  writeFile(
    join(vendor, 'package.json'),
    `${JSON.stringify(vendored, null, 2)}\n`,
  ),
])

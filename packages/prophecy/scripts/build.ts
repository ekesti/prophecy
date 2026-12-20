import { cp, mkdir, rm, writeFile } from 'node:fs/promises'
import { join, resolve } from 'node:path'

import blueprint from '../../blueprint/package.json' with { type: 'json' }
import plugin from '../../comark-toml/package.json' with { type: 'json' }
import manifest from '../package.json' with { type: 'json' }

const root = resolve(import.meta.dir, '..')
const dist = join(root, 'dist')
const toml_vendor = join(dist, 'vendor/comark-toml')
const blueprint_vendor = join(dist, 'vendor/blueprint')
const vendored_toml = {
  type: plugin.type,
  imports: { '#src/*': plugin.imports['#src/*'] },
}
const vendored_blueprint = {
  type: blueprint.type,
  imports: { '#src/*': blueprint.imports['#src/*'] },
}
const {
  private: _private,
  scripts: _scripts,
  dependencies,
  ...metadata
} = manifest
const {
  '@ekesti/blueprint': _blueprint,
  'comark-toml': _workspace,
  ...runtime
} = dependencies
const published = {
  ...metadata,
  imports: {
    '#src/*': manifest.imports['#src/*'],
    '#toml': './vendor/comark-toml/src/index.ts',
    '#blueprint': './vendor/blueprint/src/index.ts',
  },
  dependencies: { ...plugin.dependencies, ...runtime },
}

await rm(dist, { recursive: true, force: true })
await Promise.all([
  mkdir(toml_vendor, { recursive: true }),
  mkdir(blueprint_vendor, { recursive: true }),
])
await Promise.all([
  ...['src', 'app', 'schema', 'virtual.d.ts', 'README.md'].map((path) =>
    cp(join(root, path), join(dist, path), { recursive: true }),
  ),
  ...['src', 'LICENSE'].map((path) =>
    cp(join(root, '../comark-toml', path), join(toml_vendor, path), {
      recursive: true,
    }),
  ),
  ...['src', 'LICENSE'].map((path) =>
    cp(join(root, '../blueprint', path), join(blueprint_vendor, path), {
      recursive: true,
    }),
  ),
  cp(join(root, '../../LICENSE'), join(dist, 'LICENSE')),
  writeFile(
    join(dist, 'package.json'),
    `${JSON.stringify(published, null, 2)}\n`,
  ),
  writeFile(
    join(toml_vendor, 'package.json'),
    `${JSON.stringify(vendored_toml, null, 2)}\n`,
  ),
  writeFile(
    join(blueprint_vendor, 'package.json'),
    `${JSON.stringify(vendored_blueprint, null, 2)}\n`,
  ),
])

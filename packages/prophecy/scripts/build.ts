import {
  cp,
  mkdir,
  readdir,
  readFile,
  rm,
  writeFile,
} from 'node:fs/promises'
import { join, resolve } from 'node:path'

import plugin from '../../comark-toml/package.json' with { type: 'json' }
import manifest from '../package.json' with { type: 'json' }

const CORE_IMPORT_RE = /(from\s+)(['"])@ekesti\/blueprint-core\2/g

const root = resolve(import.meta.dir, '..')
const dist = join(root, 'dist')
const toml_vendor = join(dist, 'vendor/comark-toml')
const blueprint_repo = resolve(root, '../../../blueprint')
const blueprint_core_src = join(blueprint_repo, 'packages/core')
const blueprint_svelte_src = join(blueprint_repo, 'packages/svelte')
const blueprint_core_vendor = join(dist, 'vendor/blueprint-core')
const blueprint_svelte_vendor = join(dist, 'vendor/blueprint-svelte')

const blueprint_core_manifest = JSON.parse(
  await readFile(join(blueprint_core_src, 'package.json'), 'utf8'),
) as {
  readonly type: string
  readonly imports: { readonly '#src/*': string }
}

const vendored_toml = {
  type: plugin.type,
  imports: { '#src/*': plugin.imports['#src/*'] },
}
const vendored_blueprint_core = {
  type: blueprint_core_manifest.type,
  imports: { '#src/*': blueprint_core_manifest.imports['#src/*'] },
}

const {
  private: _private,
  scripts: _scripts,
  dependencies,
  ...metadata
} = manifest
const {
  '@ekesti/blueprint-core': _blueprint_core,
  '@ekesti/blueprint-svelte': _blueprint_svelte,
  'comark-toml': _workspace,
  ...runtime
} = dependencies
const published = {
  ...metadata,
  imports: {
    '#src/*': manifest.imports['#src/*'],
    '#toml': './vendor/comark-toml/src/index.ts',
    '#blueprint': './vendor/blueprint-svelte/src/index.ts',
    '#blueprint-core': './vendor/blueprint-core/src/index.ts',
  },
  dependencies: { ...plugin.dependencies, ...runtime },
}

function is_rewritable_file(name: string): boolean {
  return name.endsWith('.ts') || name.endsWith('.svelte')
}

async function rewrite_file(file: string): Promise<void> {
  const source = await readFile(file, 'utf8')
  const updated = source.replace(CORE_IMPORT_RE, '$1$2#blueprint-core$2')

  if (updated !== source) await writeFile(file, updated)
}

async function rewrite_svelte_imports(dir: string): Promise<void> {
  const entries = await readdir(dir, { withFileTypes: true })

  await Promise.all(
    entries.map((entry) => {
      const full = join(dir, entry.name)

      if (entry.isDirectory()) return rewrite_svelte_imports(full)
      return is_rewritable_file(entry.name)
        ? rewrite_file(full)
        : Promise.resolve()
    }),
  )
}

await rm(dist, { recursive: true, force: true })
await Promise.all([
  mkdir(toml_vendor, { recursive: true }),
  mkdir(blueprint_core_vendor, { recursive: true }),
  mkdir(blueprint_svelte_vendor, { recursive: true }),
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
  cp(join(blueprint_core_src, 'src'), join(blueprint_core_vendor, 'src'), {
    recursive: true,
  }),
  cp(
    join(blueprint_repo, 'LICENSE'),
    join(blueprint_core_vendor, 'LICENSE'),
  ),
  cp(
    join(blueprint_svelte_src, 'src'),
    join(blueprint_svelte_vendor, 'src'),
    { recursive: true },
  ),
  cp(
    join(blueprint_repo, 'LICENSE'),
    join(blueprint_svelte_vendor, 'LICENSE'),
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
    join(blueprint_core_vendor, 'package.json'),
    `${JSON.stringify(vendored_blueprint_core, null, 2)}\n`,
  ),
])
await rewrite_svelte_imports(join(blueprint_svelte_vendor, 'src'))

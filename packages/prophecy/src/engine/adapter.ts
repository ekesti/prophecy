import { mkdirSync, rmSync } from 'node:fs'
import { access, mkdir, symlink } from 'node:fs/promises'
import { createRequire } from 'node:module'
import { dirname, join, resolve as resolve_path } from 'node:path'
import { pathToFileURL } from 'node:url'

import type { Adapter } from '@sveltejs/kit'

import { PROPHECY_ROOT } from '#src/engine/workspace.ts'
import type { Spec } from '#src/spec/schema.ts'

const ADAPTER_PACKAGES: Readonly<Record<string, string>> = {
  vercel: '@sveltejs/adapter-vercel',
  node: '@sveltejs/adapter-node',
  auto: '@sveltejs/adapter-auto',
}

/**
 * Built-in static SvelteKit adapter: writes client assets and prerendered
 * pages directly into `out`.
 */
export function staticAdapter(out = 'build'): Adapter {
  return {
    name: '@ekesti/prophecy/static',
    adapt(builder) {
      rmSync(out, { recursive: true, force: true })
      mkdirSync(out, { recursive: true })
      builder.writeClient(out)
      builder.writePrerendered(out)
    },
  }
}

interface BunResolver {
  readonly resolveSync?: (specifier: string, from: string) => string
}

function resolve_package_entry(pkg: string, root: string): string {
  const bun = (globalThis as { Bun?: BunResolver }).Bun

  if (typeof bun?.resolveSync === 'function') {
    return bun.resolveSync(pkg, root)
  }
  const require = createRequire(join(root, 'package.json'))
  const manifest_path = require.resolve(`${pkg}/package.json`)

  return join(dirname(manifest_path), 'index.js')
}

async function ensure_kit_link(root: string): Promise<void> {
  const dest = join(root, 'node_modules', '@sveltejs', 'kit')

  try {
    await access(dest)
    return
  } catch {
    // link Prophecy's @sveltejs/kit so external adapters (e.g. adapter-vercel NFT)
    // can trace `@sveltejs/kit/node` without the site depending on `@sveltejs/kit`.
  }

  const require = createRequire(join(PROPHECY_ROOT, 'package.json'))
  const kit_dir = dirname(require.resolve('@sveltejs/kit/package.json'))

  await mkdir(dirname(dest), { recursive: true })
  await symlink(kit_dir, dest, 'dir')
}

async function load_adapter_package(
  name: string,
  pkg: string,
  root: string,
): Promise<Adapter> {
  await ensure_kit_link(root)

  let entry: string

  try {
    entry = resolve_package_entry(pkg, root)
  } catch {
    throw new Error(
      `Adapter "${name}" requires "${pkg}"; install it in your site's devDependencies`,
    )
  }

  const mod = (await import(pathToFileURL(entry).href)) as {
    default: () => Adapter
  }

  return mod.default()
}

/**
 * Resolves the SvelteKit adapter from `prophecy.config.ts` override or
 * `prophecy.toml` `[build].adapter`.
 */
export async function resolve_adapter(
  root: string,
  name: Spec['build']['adapter'],
  out: string,
  override?: Adapter,
): Promise<Adapter> {
  if (override) return override
  if (name === 'static') return staticAdapter(resolve_path(root, out))

  const pkg = ADAPTER_PACKAGES[name]

  if (!pkg) throw new Error(`Unknown adapter "${name}"`)
  return load_adapter_package(name, pkg, root)
}

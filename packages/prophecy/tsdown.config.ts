import { existsSync } from 'node:fs'
import { chmod, readdir, readFile, writeFile } from 'node:fs/promises'
import { createRequire } from 'node:module'
import { dirname, join, posix, relative, resolve } from 'node:path'

import { emitDts } from 'svelte2tsx'
import { defineConfig } from 'tsdown'

const require = createRequire(import.meta.url)
const SRC_SPEC_RE = /(['"])#src(?:\/([^'"]+))?\1/g
const DIST = resolve('dist')

function resolve_dist_target(subpath: string): string {
  if (!subpath) return join(DIST, 'index.js')
  if (subpath.endsWith('.svelte') || subpath.endsWith('.css')) {
    return join(DIST, subpath)
  }
  const direct = join(DIST, `${subpath}.js`)

  return existsSync(direct) ? direct : join(DIST, subpath, 'index.js')
}

function to_relative_specifier(from_file: string, subpath: string): string {
  const target = resolve_dist_target(subpath)
  const rel = posix.normalize(
    relative(dirname(from_file), target).replace(/\\/g, '/'),
  )

  return rel.startsWith('.') ? rel : `./${rel}`
}

async function rewrite_file(file: string): Promise<void> {
  const source = await readFile(file, 'utf8')
  const updated = source.replace(
    SRC_SPEC_RE,
    (_m, quote: string, sub?: string) =>
      `${quote}${to_relative_specifier(file, sub ?? '')}${quote}`,
  )

  if (updated !== source) await writeFile(file, updated)
}

function needs_rewrite(name: string): boolean {
  return name.endsWith('.svelte') || name.endsWith('.d.ts')
}

async function rewrite_dist_specifiers(dir: string): Promise<void> {
  const entries = await readdir(dir, { withFileTypes: true })

  await Promise.all(
    entries.map((entry) => {
      const full = join(dir, entry.name)

      if (entry.isDirectory()) return rewrite_dist_specifiers(full)
      return needs_rewrite(entry.name)
        ? rewrite_file(full)
        : Promise.resolve()
    }),
  )
}

export default defineConfig({
  entry: ['src/**/*.ts'],
  format: 'esm',
  fixedExtension: false,
  unbundle: true,
  dts: false,
  clean: true,
  deps: {
    alwaysBundle: ['comark-toml'],
    neverBundle: [/\.svelte$/, /\.css$/, /package\.json$/],
  },
  copy: [
    { from: 'src/**/*.svelte', to: 'dist', flatten: false },
    { from: 'src/**/*.css', to: 'dist', flatten: false },
    { from: 'src/**/*.webp', to: 'dist', flatten: false },
  ],
  async onSuccess() {
    await emitDts({
      libRoot: resolve('src'),
      svelteShimsPath: require.resolve('svelte2tsx/svelte-shims-v4.d.ts'),
      declarationDir: DIST,
      tsconfig: resolve('tsconfig.json'),
    })
    await rewrite_dist_specifiers(DIST)
    await chmod(join(DIST, 'cli.js'), 0o755)
  },
})

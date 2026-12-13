import type { Dirent } from 'node:fs'
import {
  access,
  copyFile,
  link as hardlink,
  mkdir,
  readdir,
  rm,
  writeFile,
} from 'node:fs/promises'
import { dirname, join, relative, resolve as resolve_path } from 'node:path'
import { fileURLToPath } from 'node:url'

export const PROPHECY_ROOT = resolve_path(
  fileURLToPath(new URL('../..', import.meta.url)),
)
export const APP_DIR = join(PROPHECY_ROOT, 'app')

export interface WorkspaceFiles {
  readonly appTemplate: string
  readonly routes: string
  readonly hooks: {
    readonly universal: string
    readonly server: string
    readonly client?: string
  }
}

async function exists(path: string): Promise<boolean> {
  try {
    await access(path)
    return true
  } catch {
    return false
  }
}

async function read_dir(dir: string): Promise<Dirent[]> {
  try {
    return await readdir(dir, { withFileTypes: true })
  } catch {
    return []
  }
}

async function first_existing(
  candidates: readonly string[],
): Promise<string | undefined> {
  const checks = await Promise.all(
    candidates.map(async (candidate) => ({
      candidate,
      ok: await exists(candidate),
    })),
  )

  return checks.find(({ ok }) => ok)?.candidate
}

async function materialize_file(
  target: string,
  dest: string,
): Promise<void> {
  try {
    await hardlink(target, dest)
  } catch (error) {
    const { code } = error as NodeJS.ErrnoException

    if (code === 'EXDEV' || code === 'EPERM' || code === 'EACCES') {
      await copyFile(target, dest)
      return
    }
    throw error
  }
}

async function copy_dir(src_dir: string, out_dir: string): Promise<void> {
  await mkdir(out_dir, { recursive: true })
  const entries = await read_dir(src_dir)

  await Promise.all(
    entries.map((entry) => {
      const from = join(src_dir, entry.name)
      const to = join(out_dir, entry.name)

      return entry.isDirectory()
        ? copy_dir(from, to)
        : materialize_file(from, to)
    }),
  )
}

async function overlay_dirs(
  base_dir: string,
  site_dir: string,
  out_dir: string,
): Promise<void> {
  await mkdir(out_dir, { recursive: true })
  const [base_entries, site_entries] = await Promise.all([
    read_dir(base_dir),
    read_dir(site_dir),
  ])
  const site_map = new Map(site_entries.map((entry) => [entry.name, entry]))
  const base_map = new Map(base_entries.map((entry) => [entry.name, entry]))
  const names = new Set([...base_map.keys(), ...site_map.keys()])

  await Promise.all(
    [...names].map((name) =>
      overlay_entry(
        name,
        base_map.get(name),
        site_map.get(name),
        base_dir,
        site_dir,
        out_dir,
      ),
    ),
  )
}

function both_dirs(
  base: Dirent | undefined,
  site: Dirent | undefined,
): boolean {
  return Boolean(base?.isDirectory() && site?.isDirectory())
}

function materialize_entry(
  entry: Dirent,
  from: string,
  dest: string,
): Promise<void> {
  return entry.isDirectory()
    ? copy_dir(from, dest)
    : materialize_file(from, dest)
}

async function overlay_entry(
  name: string,
  base: Dirent | undefined,
  site: Dirent | undefined,
  base_dir: string,
  site_dir: string,
  out_dir: string,
): Promise<void> {
  const dest = join(out_dir, name)

  if (both_dirs(base, site)) {
    await overlay_dirs(join(base_dir, name), join(site_dir, name), dest)
    return
  }
  if (site) {
    await materialize_entry(site, join(site_dir, name), dest)
    return
  }
  if (base) {
    await materialize_entry(base, join(base_dir, name), dest)
  }
}

async function link_entry_file(
  site_candidates: readonly string[],
  fallback: string,
  dest: string,
): Promise<void> {
  const found = (await first_existing(site_candidates)) ?? fallback

  await materialize_file(found, dest)
}

const ENTRY_OVERRIDES = new Set([
  'app.html',
  'hooks.ts',
  'hooks.js',
  'hooks.server.ts',
  'hooks.server.js',
])

/**
 * Returns true when a path relative to `<site>/src` participates in the
 * overlaid `.prophecy/app/` shell (`routes/**`, `app.html`,
 * `hooks*.{ts,js}`).
 */
export function is_app_override(rel_from_src: string): boolean {
  const normalized = rel_from_src.replaceAll('\\', '/')

  return normalized.startsWith('routes/') || ENTRY_OVERRIDES.has(normalized)
}

function app_dest_for(rel_from_src: string): string {
  if (rel_from_src === 'hooks.js') return 'hooks.ts'
  if (rel_from_src === 'hooks.server.js') return 'hooks.server.ts'
  return rel_from_src
}

/**
 * Incrementally re-syncs a single overlaid file in `<site>/.prophecy/app/`
 * after an editor add, atomic-save change, or unlink under `<site>/src/`.
 * Restores Prophecy's built-in default if the site override was deleted.
 */
export async function sync_workspace_file(
  root: string,
  rel_from_src: string,
): Promise<void> {
  const src_file = join(root, 'src', rel_from_src)
  const dest_rel = app_dest_for(rel_from_src)
  const dest = join(root, '.prophecy', 'app', dest_rel)
  const fallback = join(APP_DIR, dest_rel)

  await rm(dest, { force: true })
  if (await exists(src_file)) {
    await mkdir(dirname(dest), { recursive: true })
    await materialize_file(src_file, dest)
    return
  }
  if (await exists(fallback)) {
    await mkdir(dirname(dest), { recursive: true })
    await materialize_file(fallback, dest)
  }
}

/**
 * Resolves the SvelteKit `files` paths pointing at `<site>/.prophecy/app/`
 * without mutating the workspace.
 */
export async function workspace_files(
  root: string,
): Promise<WorkspaceFiles> {
  const src = join(root, 'src')
  const app_out = join(root, '.prophecy', 'app')
  const client_hook = await first_existing([
    join(src, 'hooks.client.ts'),
    join(src, 'hooks.client.js'),
  ])

  return {
    appTemplate: relative(root, join(app_out, 'app.html')),
    routes: relative(root, join(app_out, 'routes')),
    hooks: {
      universal: relative(root, join(app_out, 'hooks.ts')),
      server: relative(root, join(app_out, 'hooks.server.ts')),
      ...(client_hook ? { client: relative(root, client_hook) } : {}),
    },
  }
}

/**
 * Materializes `<site>/.prophecy/app/` by layering `<site>/src/` over
 * Prophecy's built-in app shell (`packages/prophecy/app/`). Site files win
 * on a per-file basis; zero-code sites inherit the full default shell.
 */
export async function prepare_workspace(
  root: string,
): Promise<WorkspaceFiles> {
  const src = join(root, 'src')
  const app_out = join(root, '.prophecy', 'app')
  const routes_out = join(app_out, 'routes')

  await rm(app_out, { recursive: true, force: true })
  await mkdir(app_out, { recursive: true })

  const tsconfig = {
    files: ['./env.d.ts'],
    compilerOptions: {
      rootDirs: [
        '../src/routes',
        '../.svelte-kit/types/.prophecy/app/routes',
        '../.prophecy/app/routes',
        '..',
        '../.svelte-kit/types',
      ],
    },
  }

  await Promise.all([
    writeFile(
      join(root, '.prophecy', 'env.d.ts'),
      '/// <reference types="@ekesti/prophecy/virtual" />\n',
    ),
    writeFile(
      join(root, '.prophecy', 'tsconfig.json'),
      `${JSON.stringify(tsconfig, null, 2)}\n`,
    ),
    link_entry_file(
      [join(src, 'app.html')],
      join(APP_DIR, 'app.html'),
      join(app_out, 'app.html'),
    ),
    link_entry_file(
      [join(src, 'hooks.ts'), join(src, 'hooks.js')],
      join(APP_DIR, 'hooks.ts'),
      join(app_out, 'hooks.ts'),
    ),
    link_entry_file(
      [join(src, 'hooks.server.ts'), join(src, 'hooks.server.js')],
      join(APP_DIR, 'hooks.server.ts'),
      join(app_out, 'hooks.server.ts'),
    ),
    overlay_dirs(join(APP_DIR, 'routes'), join(src, 'routes'), routes_out),
  ])

  return workspace_files(root)
}

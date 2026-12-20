import { existsSync } from 'node:fs'
import { access, realpath, writeFile } from 'node:fs/promises'
import {
  basename,
  dirname,
  join,
  relative,
  resolve as resolve_path,
} from 'node:path'
import { pathToFileURL } from 'node:url'

import { sveltekit } from '@sveltejs/kit/vite'
import {
  createBuilder,
  createServer,
  mergeConfig,
  preview as vite_preview,
  searchForWorkspaceRoot,
} from 'vite'
import type { InlineConfig, Plugin, UserConfig } from 'vite'

import type { ProphecyConfig } from '#src/config.ts'
import { resolve_adapter } from '#src/engine/adapter.ts'
import {
  is_app_override,
  prepare_workspace,
  PROPHECY_ROOT,
  sync_workspace_file,
  workspace_files,
} from '#src/engine/workspace.ts'
import { discovery_paths, site_paths } from '#src/paths.ts'
import { load_site } from '#src/resolve.ts'
import { prophecy } from '#src/vite.ts'

export interface EngineOptions {
  readonly dir: string
  readonly config?: string
}

export interface ServerOptions extends EngineOptions {
  readonly port?: number
  readonly host?: string | boolean
  readonly open?: boolean
}

export interface BuildOptions extends EngineOptions {
  readonly out?: string
}

const CONFIG_FILES = ['prophecy.config.ts', 'prophecy.config.mjs']

async function exists(path: string): Promise<boolean> {
  try {
    await access(path)
    return true
  } catch {
    return false
  }
}

async function find_config_file(root: string): Promise<string | undefined> {
  const checks = await Promise.all(
    CONFIG_FILES.map(async (name) => {
      const file = join(root, name)

      return { file, ok: await exists(file) }
    }),
  )

  return checks.find(({ ok }) => ok)?.file
}

async function load_user_config(root: string): Promise<ProphecyConfig> {
  const file = await find_config_file(root)

  if (!file) {
    return {}
  }
  const mod = (await import(pathToFileURL(file).href)) as {
    default?: ProphecyConfig
  }

  return mod.default ?? {}
}

function default_runes({
  filename,
}: {
  filename: string
}): boolean | undefined {
  return filename.split(/[/\\]/).includes('node_modules') ? undefined : true
}

function build_kit_config(
  adapter: Awaited<ReturnType<typeof resolve_adapter>>,
  files: Awaited<ReturnType<typeof prepare_workspace>>,
  entries: readonly string[],
  extra?: Readonly<Record<string, unknown>>,
): Record<string, unknown> {
  return {
    ...extra,
    adapter,
    files,
    compilerOptions: {
      runes: default_runes,
      ...(extra?.compilerOptions as Record<string, unknown> | undefined),
    },
    prerender: {
      entries: [...entries],
      handleHttpError: 'fail',
      handleMissingId: 'fail',
      handleUnseenRoutes: 'ignore',
      ...(extra?.prerender as Record<string, unknown> | undefined),
    },
  }
}

const NON_BARE_PREFIXES = ['.', '/', '\0', 'virtual:', '$', '#', 'node:']

function is_bare_specifier(source: string): boolean {
  return !NON_BARE_PREFIXES.some((prefix) => source.startsWith(prefix))
}

function remap_overlay_importer(
  importer: string,
  app_prefix: string,
  src_dir: string,
): string | undefined {
  if (!importer.startsWith(app_prefix)) {
    return undefined
  }
  return join(src_dir, importer.slice(app_prefix.length))
}

function fallback_importer(
  source: string,
  importer: string,
  app_prefix: string,
  src_dir: string,
  anchor: string,
): string | undefined {
  if (source.startsWith('.')) {
    return remap_overlay_importer(importer, app_prefix, src_dir)
  }
  return is_bare_specifier(source) ? anchor : undefined
}

const PROPHECY_OPTIMIZE_EXCLUDE = [
  '@ekesti/prophecy',
  '@ekesti/prophecy/docs',
  '@ekesti/prophecy/runtime',
  '@ekesti/prophecy/ui',
  '@ekesti/prophecy/vite',
  '@comark/svelte',
  '@lucide/svelte',
  'svelte',
]

const EXTERNAL_OPTIMIZE_EXACT = new Set([
  'svelte',
  '@comark/svelte',
  '@lucide/svelte',
])

const EXTERNAL_OPTIMIZE_PREFIXES = [
  'svelte/',
  'svelte >',
  '@sveltejs/kit >',
  '@comark/svelte/',
  '@lucide/svelte/',
]

function is_external_optimize_dep(dep: string): boolean {
  return (
    EXTERNAL_OPTIMIZE_EXACT.has(dep) ||
    EXTERNAL_OPTIMIZE_PREFIXES.some((prefix) => dep.startsWith(prefix))
  )
}

function prune_unresolvable_optimize_deps(
  deps: { include?: string[]; exclude?: string[] } | undefined,
): void {
  if (!deps?.include?.length) {
    return
  }
  deps.include = deps.include.filter(
    (dep) => !is_external_optimize_dep(dep),
  )
}

function prophecy_engine_resolve(root: string): Plugin {
  const anchor = join(PROPHECY_ROOT, 'package.json')
  const src_dir = join(root, 'src')
  const src_prefix = `${src_dir}/`
  const app_prefix = `${join(root, '.prophecy', 'app')}/`
  const has_local_svelte = existsSync(join(root, 'node_modules', 'svelte'))

  return {
    name: 'prophecy:engine-resolve',
    configResolved(config) {
      if (has_local_svelte) {
        return
      }
      prune_unresolvable_optimize_deps(config.optimizeDeps)
      for (const env of Object.values(config.environments ?? {})) {
        prune_unresolvable_optimize_deps(env.optimizeDeps)
      }
    },
    configureServer(server) {
      const sync_change = (file: string) => {
        if (!file.startsWith(src_prefix)) return
        const rel = relative(src_dir, file)

        if (is_app_override(rel)) {
          void sync_workspace_file(root, rel)
        }
      }

      server.watcher.on('add', sync_change)
      server.watcher.on('change', sync_change)
      server.watcher.on('unlink', sync_change)
    },
    async resolveId(source, importer, options) {
      const fallback = importer
        ? fallback_importer(source, importer, app_prefix, src_dir, anchor)
        : undefined

      if (!fallback) {
        return null
      }
      const direct = await this.resolve(source, importer, {
        ...options,
        skipSelf: true,
      })

      return (
        direct ??
        this.resolve(source, fallback, { ...options, skipSelf: true })
      )
    },
  }
}

async function canonical_root(dir: string): Promise<string> {
  const resolved = resolve_path(dir)

  try {
    return await realpath(resolved)
  } catch {
    return resolved
  }
}

async function with_cwd<T>(dir: string, fn: () => Promise<T>): Promise<T> {
  const previous = process.cwd()

  if (previous === dir) {
    return fn()
  }
  process.chdir(dir)
  try {
    return await fn()
  } finally {
    process.chdir(previous)
  }
}

/**
 * Builds the Vite UserConfig for a prepared workspace (also imported by the
 * generated `.prophecy/vite.config.mjs` so SvelteKit's forked postbuild
 * workers resolve the exact same kit config).
 */
function nearest_node_modules(start: string): string | undefined {
  let dir = start

  while (true) {
    if (basename(dir) === 'node_modules') {
      return dir
    }
    const parent = dirname(dir)

    if (parent === dir) {
      return undefined
    }
    dir = parent
  }
}

async function has_route(
  root: string,
  route_file: string,
): Promise<boolean> {
  return (
    (await exists(join(root, 'src', 'routes', route_file))) ||
    (await exists(join(PROPHECY_ROOT, 'app', 'routes', route_file)))
  )
}

function discovery_route_file(path: string): string {
  if (path.endsWith('.md')) return '[...path].md/+server.ts'
  return `${path.slice(1)}/+server.ts`
}

async function available_discovery_paths(
  root: string,
  paths: readonly string[],
): Promise<string[]> {
  const unique_files = [...new Set(paths.map(discovery_route_file))]
  const checks = await Promise.all(
    unique_files.map(
      async (file) => [file, await has_route(root, file)] as const,
    ),
  )
  const present = new Set(
    checks.filter(([, ok]) => ok).map(([file]) => file),
  )

  return paths.filter((path) => present.has(discovery_route_file(path)))
}

async function error_page_paths(
  root: string,
  site: Awaited<ReturnType<typeof load_site>>,
): Promise<string[]> {
  if (site.entries.get(site.spec.i18n.default)?.has('404')) return []
  return (await has_route(root, '404/+page.svelte')) ? ['/404'] : []
}

export async function resolve_vite_config(
  options: BuildOptions,
): Promise<UserConfig> {
  const root = await canonical_root(options.dir)
  const [user_config, files] = await Promise.all([
    load_user_config(root),
    workspace_files(root),
  ])
  const site = await load_site(root, {
    config: options.config,
    drafts: user_config.drafts,
  })
  const out = options.out ?? site.spec.build.out
  const adapter = await resolve_adapter(
    root,
    site.spec.build.adapter,
    out,
    user_config.adapter,
  )
  const [discovery, error_pages] = await Promise.all([
    available_discovery_paths(root, discovery_paths(site)),
    error_page_paths(root, site),
  ])
  const prerender_paths = [
    ...site_paths(site),
    ...discovery,
    ...error_pages,
  ]
  const kit_options = build_kit_config(
    adapter,
    files,
    prerender_paths,
    user_config.kit as Readonly<Record<string, unknown>> | undefined,
  )
  const prophecy_workspace = searchForWorkspaceRoot(PROPHECY_ROOT)
  const prophecy_node_modules = nearest_node_modules(PROPHECY_ROOT)
  const allow = [
    ...new Set([
      root,
      PROPHECY_ROOT,
      prophecy_workspace,
      ...(prophecy_node_modules ? [prophecy_node_modules] : []),
    ]),
  ]
  const base: UserConfig = {
    root,
    cacheDir: join(root, '.prophecy', 'vite'),
    resolve: {
      dedupe: [
        'svelte',
        '@sveltejs/kit',
        '@comark/svelte',
        '@lucide/svelte',
      ],
    },
    server: { fs: { allow } },
    optimizeDeps: {
      exclude: PROPHECY_OPTIMIZE_EXCLUDE,
    },
    ssr: {
      noExternal: [
        '@ekesti/prophecy',
        '@comark/svelte',
        '@lucide/svelte',
        '@sveltejs/kit',
        'svelte',
      ],
    },
    plugins: [
      prophecy_engine_resolve(root),
      prophecy({
        root,
        config: options.config,
        drafts: user_config.drafts,
      }),
      sveltekit(kit_options as Parameters<typeof sveltekit>[0]),
    ],
  }

  return user_config.vite ? mergeConfig(base, user_config.vite) : base
}

async function prepare_vite_config(
  root: string,
  options: BuildOptions,
  extra_vite?: InlineConfig,
): Promise<InlineConfig> {
  const config_file = join(root, '.prophecy', 'vite.config.mjs')
  const payload = JSON.stringify({
    dir: root,
    ...(options.config ? { config: options.config } : {}),
    ...(options.out ? { out: options.out } : {}),
  })
  const loader = [
    `import { resolve_vite_config } from ${JSON.stringify(import.meta.url)}`,
    `export default await resolve_vite_config(${payload})`,
    '',
  ].join('\n')

  await prepare_workspace(root)
  await writeFile(config_file, loader)

  return {
    root,
    configFile: config_file,
    ...extra_vite,
  }
}

/**
 * Prepares `.prophecy/app/` and runs SvelteKit type generation without
 * needing a `vite.config.ts`.
 */
export async function run_sync(options: EngineOptions): Promise<void> {
  const root = await canonical_root(options.dir)

  await with_cwd(root, async () => {
    const inline = await prepare_vite_config(root, options, {
      logLevel: 'silent',
      server: { middlewareMode: true },
    })
    const server = await createServer(inline)

    await server.close()
  })
}

/**
 * Starts the Prophecy dev server with live HMR.
 */
export async function run_dev(options: ServerOptions): Promise<void> {
  const root = await canonical_root(options.dir)

  if (process.cwd() !== root) {
    process.chdir(root)
  }
  const inline = await prepare_vite_config(root, options, {
    server: {
      port: options.port,
      host: options.host,
      open: options.open,
    },
  })
  const server = await createServer(inline)

  await server.listen()
  server.printUrls()
}

/**
 * Builds the site for deployment using the configured adapter.
 */
export async function run_build(options: BuildOptions): Promise<void> {
  const root = await canonical_root(options.dir)

  await with_cwd(root, async () => {
    const inline = await prepare_vite_config(root, options)
    const builder = await createBuilder(inline)

    await builder.buildApp()
  })
}

/**
 * Previews the last production build locally.
 */
export async function run_preview(options: ServerOptions): Promise<void> {
  const root = await canonical_root(options.dir)

  if (process.cwd() !== root) {
    process.chdir(root)
  }
  const inline = await prepare_vite_config(root, options, {
    preview: {
      port: options.port,
      host: options.host,
      open: options.open,
    },
  })
  const server = await vite_preview(inline)

  server.printUrls()
}

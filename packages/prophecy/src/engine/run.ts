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

import type { ProphecyConfig } from '#src/config'
import { resolve_adapter } from '#src/engine/adapter'
import {
  is_app_override,
  prepare_workspace,
  PROPHECY_ROOT,
  sync_workspace_file,
  workspace_files,
} from '#src/engine/workspace'
import { discovery_paths, site_paths } from '#src/paths'
import { brand_specifier, resolve_from_module_dir } from '#src/plugin'
import type { ProphecyPlugin } from '#src/plugin'
import { load_site } from '#src/resolve'
import { prophecy } from '#src/vite'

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

const CONFIG_FILES = [
  'prophecy.config.ts',
  'prophecy.config.mts',
  'prophecy.config.mjs',
  'prophecy.config.js',
]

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

interface _LoadedUserConfig {
  readonly config: ProphecyConfig
  readonly file?: string
}

async function load_user_config(root: string): Promise<_LoadedUserConfig> {
  const file = await find_config_file(root)

  if (!file) {
    return { config: {} }
  }
  const mod = (await import(
    /* @vite-ignore */ pathToFileURL(file).href
  )) as {
    default?: ProphecyConfig
  }

  return { config: mod.default ?? {}, file }
}

function default_runes({
  filename,
}: {
  filename: string
}): boolean | undefined {
  return filename.split(/[/\\]/).includes('node_modules') ? undefined : true
}

function normalize_origin(origin: string | undefined): string | undefined {
  if (!origin) return undefined
  try {
    return new URL(origin).origin
  } catch {
    return origin.replace(/\/+$/, '')
  }
}

function merge_kit_paths(
  origin: string | undefined,
  extra_paths: Record<string, unknown> | undefined,
): Record<string, unknown> | undefined {
  const normalized = normalize_origin(origin)

  if (!normalized && !extra_paths) return undefined
  return {
    ...(normalized ? { origin: normalized } : {}),
    ...extra_paths,
  }
}

export function build_kit_config(
  adapter: Awaited<ReturnType<typeof resolve_adapter>>,
  files: Awaited<ReturnType<typeof prepare_workspace>>,
  entries: readonly string[],
  origin: string | undefined,
  extra?: Readonly<Record<string, unknown>>,
): Record<string, unknown> {
  const paths = merge_kit_paths(
    origin,
    extra?.paths as Record<string, unknown> | undefined,
  )

  return {
    ...extra,
    adapter,
    files,
    ...(paths ? { paths } : {}),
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
  '@ekesti/prophecy/internal',
  '@ekesti/prophecy/internal/runtime',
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
          void sync_workspace_file(root, rel).catch((reason: unknown) => {
            console.error(reason)
          })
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

function package_name_of(specifier: string): string | undefined {
  if (!is_bare_specifier(specifier)) return undefined
  const parts = specifier.split('/')

  if (specifier.startsWith('@') && parts.length >= 2) {
    return `${parts[0]}/${parts[1]}`
  }
  return parts[0]
}

function external_extension_packages(
  site_plugins: readonly string[],
  config_plugins: readonly string[],
  extra_specifiers: readonly string[],
  brand: string | undefined,
): string[] {
  const specifiers = [
    ...site_plugins,
    ...config_plugins,
    ...extra_specifiers,
    ...(brand ? [brand] : []),
  ]
  const names = specifiers
    .map(package_name_of)
    .filter((name): name is string => name !== undefined)

  return [...new Set([...specifiers.filter(is_bare_specifier), ...names])]
}

function inline_plugin_entries(
  list: readonly (string | ProphecyPlugin)[],
): ProphecyPlugin[] {
  return list.filter(
    (entry): entry is ProphecyPlugin => typeof entry !== 'string',
  )
}

function extract_user_plugins(
  config: ProphecyConfig,
  config_dir: string,
  root: string,
): {
  readonly specifiers: readonly string[]
  readonly clientSpecifiers: readonly string[]
  readonly serverSpecifiers: readonly string[]
  readonly styles: readonly string[]
  readonly hasInline: boolean
  readonly hasMarkdownComark: boolean
} {
  const list = config.plugins ?? []
  const inline = inline_plugin_entries(list)

  return {
    specifiers: list.filter(
      (entry): entry is string => typeof entry === 'string',
    ),
    clientSpecifiers: inline.flatMap((plugin) =>
      plugin.client
        ? [resolve_from_module_dir(config_dir, root, plugin.client)]
        : [],
    ),
    serverSpecifiers: inline.flatMap((plugin) =>
      plugin.server
        ? [resolve_from_module_dir(config_dir, root, plugin.server)]
        : [],
    ),
    styles: inline.flatMap((plugin) =>
      (plugin.styles ?? []).map((style) =>
        resolve_from_module_dir(config_dir, root, style),
      ),
    ),
    hasInline: inline.length > 0,
    hasMarkdownComark: Boolean(config.markdown?.comarkPlugins?.length),
  }
}

function config_brand_specifier(
  user_brand: ProphecyConfig['brand'],
  spec_brand: Parameters<typeof brand_specifier>[0],
): string | undefined {
  if (typeof user_brand === 'string') return user_brand
  return brand_specifier(spec_brand)
}

export async function resolve_vite_config(
  options: BuildOptions,
): Promise<UserConfig> {
  const root = await canonical_root(options.dir)
  const [loaded_user, files] = await Promise.all([
    load_user_config(root),
    workspace_files(root),
  ])
  const user_config = loaded_user.config
  const config_dir = loaded_user.file ? dirname(loaded_user.file) : root
  const user_plugins = extract_user_plugins(user_config, config_dir, root)
  const site = await load_site(root, {
    config: options.config,
    drafts: user_config.drafts,
    brand: user_config.brand,
    brandDir: config_dir,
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
    site.spec.site.origin,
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
  const extension_pkgs = external_extension_packages(
    site.spec.plugins,
    user_plugins.specifiers,
    [...user_plugins.clientSpecifiers, ...user_plugins.serverSpecifiers],
    config_brand_specifier(user_config.brand, site.spec.theme.brand),
  )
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
      exclude: [
        ...new Set([...PROPHECY_OPTIMIZE_EXCLUDE, ...extension_pkgs]),
      ],
    },
    ssr: {
      noExternal: [
        ...new Set([
          '@ekesti/prophecy',
          '@comark/svelte',
          '@lucide/svelte',
          '@sveltejs/kit',
          'svelte',
          ...extension_pkgs,
        ]),
      ],
    },
    plugins: [
      prophecy_engine_resolve(root),
      prophecy({
        root,
        config: options.config,
        drafts: user_config.drafts,
        brand: user_config.brand,
        brandDir: config_dir,
        plugins: user_plugins.specifiers,
        clientPlugins: user_plugins.clientSpecifiers,
        serverPlugins: user_plugins.serverSpecifiers,
        pluginStyles: user_plugins.styles,
        configFile: loaded_user.file,
        hasInlinePlugins: user_plugins.hasInline,
        hasMarkdownComark: user_plugins.hasMarkdownComark,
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

import { describe, expect, it } from 'bun:test'
import { join } from 'node:path'

import { check_content } from '../src/commands/check-content'
import { is_app_override } from '../src/engine/workspace'
import { load_site, resolve_site } from '../src/resolve'
import {
  prophecy,
  serializePluginsClient,
  serializePluginsServer,
  serializeSearchLoader,
  serializeServer,
  serializeSlots,
  serializeTheme,
  VIRTUAL_PLUGINS_CLIENT_ID,
  VIRTUAL_PLUGINS_SERVER_ID,
  VIRTUAL_SLOTS_ID,
  VIRTUAL_THEME_ID,
} from '../src/vite'
import { make_site, MINIMAL } from './site'

const MOCK_BRAND_SPECIFIER = './vendor/acme-brand/index.ts'
const MOCK_BRAND_SOURCE = `const ACCENTS = {
  vermilion: { light: '#c94a1d', dark: '#e07a52' },
  forest: { light: '#2d6a4f', dark: '#52b788' },
}

export function createBrand(options = {}) {
  const pair = ACCENTS[options.accent] ?? ACCENTS.vermilion
  const footer =
    options.footerNote === false
      ? undefined
      : { note: options.footerNote ?? '© Acme Labs' }

  return {
    name: '@acme/brand/prophecy',
    styles: ['@acme/brand/prophecy/theme.css'],
    defaults: {
      site: {
        icon: 'data:image/svg+xml,<svg/>',
        logo: { svg: 'data:image/svg+xml,<svg/>', tint: 'currentColor' },
      },
      theme: {
        accent: pair.light,
        accentDark: pair.dark,
        fonts: {
          display: "'Archivo', sans-serif",
          sans: "'Inter', sans-serif",
          mono: "'IBM Plex Mono', monospace",
        },
      },
      ...(footer ? { footer } : {}),
    },
  }
}

export default createBrand()
`

describe('brand layer & theme virtual module', () => {
  it('applies brand defaults without leaking brand accentDark over explicit user accent', async () => {
    const root = await make_site({
      'prophecy.toml': `${MINIMAL}logo = false
[theme]
brand = ${JSON.stringify(MOCK_BRAND_SPECIFIER)}
accent = "#123456"
[theme.fonts]
mono = "'JetBrains Mono', monospace"
`,
      'vendor/acme-brand/index.ts': MOCK_BRAND_SOURCE,
      'content/index.md': '# Branded\n',
      'content/_theme.css': ':root { --p-accent: #123456; }\n',
    })

    const site = await load_site(root)

    expect(site.brand?.name).toBe('@acme/brand/prophecy')
    expect(site.spec.site.icon).toBeDefined()
    expect(site.spec.site.logo).toBe(false)
    expect(site.spec.theme.accent).toBe('#123456')
    // P0 #6: explicit user accent must NOT inherit mismatched brand accentDark
    expect(site.spec.theme.accent_dark).toBeUndefined()
    expect(site.spec.theme.fonts?.mono).toBe("'JetBrains Mono', monospace")
    expect(site.spec.theme.fonts?.display).toContain('Archivo')
    expect(site.spec.footer?.note).toBe('© Acme Labs')

    const code = serializeTheme(site, {
      pluginStyles: [join(root, 'plugins', 'demo', 'plugin.css')],
    })

    expect(code).toContain('import "@ekesti/prophecy/ui/chrome.css"')
    expect(code).toContain(
      'import "@ekesti/prophecy/docs/styles/tokens.css"',
    )
    expect(code).toContain(
      'import "@ekesti/prophecy/docs/styles/prose.css"',
    )
    // P0 #2: plugin styles come before brand styles, and brand JS is NEVER eagerly imported
    expect(code.indexOf('plugin.css')).toBeGreaterThan(-1)
    expect(code.indexOf('@acme/brand/prophecy/theme.css')).toBeGreaterThan(
      code.indexOf('plugin.css'),
    )
    expect(code).toContain(join(root, 'content', '_theme.css'))
    expect(code).not.toContain('export const brand')
    expect(code).not.toContain('import * as _brandMod')
    expect(code).not.toContain(
      `from ${JSON.stringify(join(root, 'vendor', 'acme-brand', 'index.ts'))}`,
    )
  })

  it('inherits brand accent and accentDark together when user leaves theme.accent unset', async () => {
    const root = await make_site({
      'prophecy.toml': `${MINIMAL}[theme]
brand = ${JSON.stringify(MOCK_BRAND_SPECIFIER)}
`,
      'vendor/acme-brand/index.ts': MOCK_BRAND_SOURCE,
      'content/index.md': '# Default Brand\n',
    })
    const site = await load_site(root)

    expect(site.spec.theme.accent).toBeDefined()
    expect(site.spec.theme.accent_dark).toBe('#e07a52')
  })

  it('instantiates parameterized [theme.brand] tables via brand factory exports', async () => {
    const root = await make_site({
      'prophecy.toml': `${MINIMAL}[theme.brand]
from = ${JSON.stringify(MOCK_BRAND_SPECIFIER)}
accent = "forest"
footerNote = false
`,
      'vendor/acme-brand/index.ts': MOCK_BRAND_SOURCE,
      'content/index.md': '# Parameterized Brand\n',
    })
    const site = await load_site(root)

    expect(site.brand?.name).toBe('@acme/brand/prophecy')
    expect(site.spec.theme.accent).toBe('#2d6a4f')
    expect(site.spec.footer?.note).toBeUndefined()
  })

  it('resolves relative brand.styles and plugin.styles against their module directories', async () => {
    const root = await make_site({
      'prophecy.toml': `prophecy = 1
plugins = ["./vendor/my-plugin/index.ts"]

[site]
id = "tiny"
title = "Tiny"

[theme]
brand = "./vendor/my-brand/index.ts"
`,
      'vendor/my-brand/theme.css':
        '@layer prophecy.brand { :root { --b: 1; } }\n',
      'vendor/my-brand/index.ts': `export default {
  name: 'my-brand',
  styles: ['./theme.css'],
}
`,
      'vendor/my-plugin/plugin.css':
        '@layer prophecy.plugins { :root { --p: 1; } }\n',
      'vendor/my-plugin/client.ts': `export default {
  name: 'my-plugin',
  components: { CustomCard: {} },
  slots: { navEnd: {} },
}
`,
      'vendor/my-plugin/server.ts': `export default {
  name: 'my-plugin',
  dataKey: 'custom',
  loadPageData: async () => ({ ok: true }),
}
`,
      'vendor/my-plugin/index.ts': `export default {
  name: 'my-plugin',
  client: './client.ts',
  server: './server.ts',
  styles: ['./plugin.css'],
}
`,
      'content/index.md': '# Relative Assets\n',
    })
    const plugin = prophecy({ root })

    await plugin.buildStart()
    const theme_code = await plugin.load(`\0${VIRTUAL_THEME_ID}`)
    const client_code = await plugin.load(`\0${VIRTUAL_PLUGINS_CLIENT_ID}`)
    const server_code = await plugin.load(`\0${VIRTUAL_PLUGINS_SERVER_ID}`)

    const expected_plugin_css = join(
      root,
      'vendor',
      'my-plugin',
      'plugin.css',
    )
    const expected_brand_css = join(root, 'vendor', 'my-brand', 'theme.css')

    expect(theme_code).toContain(expected_plugin_css)
    expect(theme_code).toContain(expected_brand_css)
    expect(theme_code?.indexOf(expected_plugin_css)).toBeLessThan(
      theme_code?.indexOf(expected_brand_css) ?? -1,
    )
    expect(client_code).toContain(
      join(root, 'vendor', 'my-plugin', 'client.ts'),
    )
    expect(client_code).not.toContain('server.ts')
    expect(server_code).toContain(
      join(root, 'vendor', 'my-plugin', 'server.ts'),
    )
    expect(server_code).not.toContain('client.ts')
  })

  it('reports a diagnostic when theme.brand cannot be resolved', async () => {
    const root = await make_site({
      'prophecy.toml': `${MINIMAL}[theme]\nbrand = "./missing-brand.ts"\n`,
      'content/index.md': '# Missing Brand\n',
    })

    const { diagnostics } = await resolve_site(root)

    expect(diagnostics).toMatchObject([
      {
        level: 'error',
        file: 'prophecy.toml',
        path: 'theme.brand',
      },
    ])
  })
})

describe('split plugins, slots, server Vary, and check-content awareness', () => {
  it('splits virtual:prophecy/plugins/{client,server} and never leaks prophecy.config.ts to client', async () => {
    const root = await make_site({
      'prophecy.toml': `prophecy = 1
[site]
id = "tiny"
title = "Tiny"
preset = "docs"
`,
      'src/slots.ts': 'export const slots = {}\n',
      'content/index.md': '# Home\n',
    })
    const site = await load_site(root)
    const config_file = join(root, 'prophecy.config.ts')

    const client_code = serializePluginsClient(site, {
      entries: ['@ppcp/benchmark/client'],
    })
    const server_code = serializePluginsServer({
      entries: ['@ppcp/benchmark/server'],
      configFile: config_file,
      hasInlinePlugins: true,
      hasMarkdownComark: true,
    })

    expect(client_code).toContain('@ppcp/benchmark/client')
    expect(client_code).toContain('export const components')
    expect(client_code).toContain('export const slots')
    expect(client_code).not.toContain('prophecy.config')
    expect(client_code).not.toContain('loadPluginPageData')

    expect(server_code).toContain('@ppcp/benchmark/server')
    expect(server_code).toContain(config_file)
    expect(server_code).toContain(
      'export async function loadPluginPageData',
    )
    expect(server_code).toContain('export const comarkPlugins')
    expect(server_code).toContain('_userConfig?.markdown?.comarkPlugins')

    const slots_code = serializeSlots(join(root, 'src', 'slots.ts'))

    expect(slots_code).toContain(VIRTUAL_PLUGINS_CLIENT_ID)
    expect(slots_code).toContain(join(root, 'src', 'slots.ts'))

    const server_mod = serializeServer(site)

    expect(server_mod).toContain('negotiateMarkdownResponse')
    expect(server_mod).toContain('appendVaryAccept')
    expect(server_mod).toContain('export const markdownPages')

    const search_code = serializeSearchLoader(site)

    expect(search_code).toContain('export async function loadSearchIndex')

    const plugin = prophecy({ root })

    expect(plugin.resolveId(VIRTUAL_THEME_ID)).toBe(`\0${VIRTUAL_THEME_ID}`)
    expect(plugin.resolveId(VIRTUAL_SLOTS_ID)).toBe(`\0${VIRTUAL_SLOTS_ID}`)
    expect(plugin.resolveId(VIRTUAL_PLUGINS_CLIENT_ID)).toBe(
      `\0${VIRTUAL_PLUGINS_CLIENT_ID}`,
    )
    expect(plugin.resolveId(VIRTUAL_PLUGINS_SERVER_ID)).toBe(
      `\0${VIRTUAL_PLUGINS_SERVER_ID}`,
    )
  })

  it('check_content validates plugin MDC components from prophecy.toml & prophecy.config.ts without hiding unknown tags', async () => {
    const root = await make_site({
      'prophecy.toml': `prophecy = 1
plugins = ["./plugins/card.ts"]

[site]
id = "tiny"
title = "Tiny"
`,
      'plugins/card.ts': `export default {
  name: 'card-plugin',
  components: { FancyMetric: {} },
}
`,
      'prophecy.config.ts': `export default {
  plugins: [
    {
      name: 'inline-plugin',
      components: { InlineBanner: {} },
    },
  ],
}
`,
      'content/index.md': `# Check

::fancy-metric
::

::inline-banner
::

::unknown-typo
::
`,
    })
    const site = await load_site(root)
    const diagnostics = await check_content(site)

    expect(diagnostics.map(({ message }) => message)).toEqual([
      'Unknown MDC component "::unknown-typo"',
    ])
  })

  it('invalidates only server + search modules on single markdown edits and excludes hooks.client from app overlays', async () => {
    expect(is_app_override('hooks.client.ts')).toBe(false)
    expect(is_app_override('hooks.client.js')).toBe(false)
    expect(is_app_override('hooks.ts')).toBe(true)
    expect(is_app_override('hooks.js')).toBe(true)

    const root = await make_site({
      'prophecy.toml': `${MINIMAL}preset = "docs"\n`,
      'content/index.md': '# Home\n',
    })
    const plugin = prophecy({ root })
    const listeners = new Map<string, (file: string) => void>()
    const invalidated: string[] = []
    let full_invalidations = 0
    let reloads = 0

    plugin.configureServer({
      watcher: {
        add() {},
        on(event, fn) {
          listeners.set(event, fn)
        },
      },
      moduleGraph: {
        invalidateAll() {
          full_invalidations += 1
        },
        getModuleById(id) {
          return { id }
        },
        invalidateModule(mod) {
          if (mod.id) invalidated.push(mod.id)
        },
      },
      ws: {
        send() {
          reloads += 1
        },
      },
    })

    await plugin.buildStart()
    listeners.get('change')?.(join(root, 'content', 'index.md'))

    expect(full_invalidations).toBe(0)
    expect(reloads).toBe(1)
    expect(invalidated).toContain('\0virtual:prophecy/server')
    expect(invalidated).toContain('\0virtual:prophecy/search')
    expect(invalidated).toContain('\0virtual:prophecy/search/en')

    // Editing content/_theme.css lets Vite CSS HMR handle it without a forced reload.
    listeners.get('change')?.(join(root, 'content', '_theme.css'))
    expect(reloads).toBe(1)
  })

  it('extracts trailing shorthand component keys without a trailing comma in static plugin inspection', async () => {
    const root = await make_site({
      'prophecy.toml': `plugins = ["./vendor/shorthand/client.js"]\n${MINIMAL}`,
      'vendor/shorthand/client.js': `import Foo from "./foo.svelte";\nimport BarMeta from "./bar-meta.svelte";\nexport default {\n  name: "shorthand",\n  components: {\n    Foo,\n    BarMeta\n  }\n};\n`,
      'content/index.md': '# Home\n\n::foo\n::\n\n::bar-meta\n::\n',
    })
    const site = await load_site(root)
    const diags = await check_content(site)
    const unknown = diags.filter((d) =>
      d.message.includes('Unknown MDC component'),
    )

    expect(unknown).toEqual([])
  })
})

import type { Adapter } from '@sveltejs/kit'
import type { sveltekit } from '@sveltejs/kit/vite'
import type { ComarkPlugin } from 'comark'
import type { UserConfig } from 'vite'

import type {
  ProphecyBrandLayer,
  ProphecyPlugin,
  ProphecySlots,
} from '#src/plugin.ts'

export type KitConfig = Omit<
  NonNullable<Parameters<typeof sveltekit>[0]>,
  'adapter' | 'files'
>

/**
 * Markdown pipeline configuration in `prophecy.config.ts`.
 */
export interface ProphecyMarkdownConfig {
  /**
   * Extra Comark plugins merged after Prophecy's built-in Markdown plugins
   * across page rendering and `prophecy check`.
   */
  readonly comarkPlugins?: readonly ComarkPlugin[]
}

/**
 * Programmatic site configuration (`prophecy.config.ts`). Only needed when
 * a site wants custom adapter options, SvelteKit tweaks, inline brands,
 * plugins, Markdown Comark plugins, layout slots, or Vite extensions beyond
 * `prophecy.toml`.
 */
export interface ProphecyConfig {
  /**
   * Custom SvelteKit adapter instance; overrides `[build].adapter` in
   * `prophecy.toml`.
   */
  readonly adapter?: Adapter
  /**
   * Include entries marked `draft = true` during dev and build.
   */
  readonly drafts?: boolean
  /**
   * Optional brand layer (module specifier string or `ProphecyBrandLayer`
   * instance such as `createEkestiBrand({ accent: 'forest' })`). Overrides
   * `[theme].brand` in `prophecy.toml`.
   */
  readonly brand?: string | ProphecyBrandLayer
  /**
   * Optional Prophecy plugins (module specifiers or inline `ProphecyPlugin`
   * instances), merged with `plugins` in `prophecy.toml`.
   */
  readonly plugins?: readonly (string | ProphecyPlugin)[]
  /**
   * Optional Markdown parsing extensions (`comarkPlugins`).
   */
  readonly markdown?: ProphecyMarkdownConfig
  /**
   * Optional named layout slot components. For zero-server-leak client
   * bundling, prefer exporting `slots` from `src/slots.ts`.
   */
  readonly slots?: ProphecySlots
  /**
   * Optional SvelteKit configuration overrides merged onto Prophecy's
   * defaults.
   */
  readonly kit?: KitConfig
  /**
   * Optional Vite `UserConfig` extensions merged via Vite's `mergeConfig`.
   */
  readonly vite?: UserConfig
}

/**
 * Type helper for authoring an optional `prophecy.config.ts`.
 */
export function defineConfig(config: ProphecyConfig): ProphecyConfig {
  return config
}

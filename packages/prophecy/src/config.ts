import type { Adapter } from '@sveltejs/kit'
import type { sveltekit } from '@sveltejs/kit/vite'
import type { UserConfig } from 'vite'

export type KitConfig = Omit<
  NonNullable<Parameters<typeof sveltekit>[0]>,
  'adapter' | 'files'
>

/**
 * Programmatic site configuration (`prophecy.config.ts`). Only needed when
 * a site wants custom adapter options, SvelteKit tweaks, or Vite extensions
 * beyond `prophecy.toml`.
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

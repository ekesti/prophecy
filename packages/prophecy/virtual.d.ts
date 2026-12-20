declare module 'virtual:prophecy/runtime' {
  import type { I18nSpec, Path, StringCatalog } from '@ekesti/prophecy'

  export const i18n: I18nSpec
  export const catalog: StringCatalog
  export function reroute(event: { readonly url: URL }): string
  export function localeOf(input: string | Pick<URL, 'pathname'>): string
  export function delocalize(input: string | Pick<URL, 'pathname'>): string
  export function pathOf(slug: string, locale?: string): Path
}

declare module 'virtual:prophecy/server' {
  import type { Site } from '@ekesti/prophecy'

  export const site: Site
  export const markdownPages: ReadonlyMap<string, string>
  export function handle<
    Event extends { readonly request: Request },
    Result,
  >(input: {
    readonly event: Event
    readonly resolve: (
      event: Event,
      options?: {
        readonly transformPageChunk?: (input: {
          readonly html: string
          readonly done: boolean
        }) => string
      },
    ) => Result
  }): Result | Promise<Response>
}

declare module 'virtual:prophecy/strings' {
  import type { DeclaredString } from '@ekesti/prophecy'

  export const declared: readonly DeclaredString[]
}

declare module 'virtual:prophecy/search' {
  import type { SearchIndex } from '@ekesti/prophecy/docs'

  export function loadSearchIndex(locale: string): Promise<SearchIndex>
}

declare module 'virtual:prophecy/search/*' {
  import type { SearchIndex } from '@ekesti/prophecy/docs'

  export const index: SearchIndex
  export default index
}

declare module 'virtual:prophecy/components' {
  export const components: Readonly<Record<string, unknown>>
  export default components
}

declare module 'virtual:prophecy/slots' {
  import type { ProphecySlots } from '@ekesti/prophecy'

  export const slots: ProphecySlots
  export default slots
}

declare module 'virtual:prophecy/theme' {
  import type { Spec } from '@ekesti/prophecy'

  export const theme: Spec['theme']
  export const grain: boolean
}

declare module 'virtual:prophecy/plugins/client' {
  import type { ProphecyPlugin, ProphecySlots } from '@ekesti/prophecy'

  export const plugins: readonly ProphecyPlugin[]
  export const components: Readonly<Record<string, unknown>>
  export const slots: ProphecySlots
  export default plugins
}

declare module 'virtual:prophecy/plugins/server' {
  import type {
    ProphecyPageDataContext,
    ProphecyPlugin,
  } from '@ekesti/prophecy'
  import type { ComarkPlugin } from 'comark'

  export const plugins: readonly ProphecyPlugin[]
  export const comarkPlugins: readonly ComarkPlugin[]
  export function loadPluginPageData(
    context: ProphecyPageDataContext,
  ): Promise<Readonly<Record<string, unknown>>>
  export default plugins
}

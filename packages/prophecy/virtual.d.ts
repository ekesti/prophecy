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
  }): Result
}

declare module 'virtual:prophecy/strings' {
  import type { DeclaredString } from '@ekesti/prophecy'

  export const declared: readonly DeclaredString[]
}

declare module 'virtual:prophecy/search' {
  import type { SearchRecord } from '@ekesti/prophecy/runtime'

  export function loadSearchIndex(
    locale: string,
  ): Promise<readonly SearchRecord[]>
}

declare module 'virtual:prophecy/search/*' {
  import type { SearchRecord } from '@ekesti/prophecy/runtime'

  export const records: readonly SearchRecord[]
  export default records
}

declare module 'virtual:prophecy/components' {
  export const components: Readonly<Record<string, unknown>>
  export default components
}

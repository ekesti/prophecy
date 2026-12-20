import { getContext, setContext } from 'svelte'

import type { TocItem } from '#src/docs/markdown.ts'

export interface TocContext {
  readonly items: readonly TocItem[]
}

export type TocContextInput =
  | TocContext
  | readonly TocItem[]
  | (() => readonly TocItem[])

const TOC_KEY = Symbol.for('prophecy:toc')

function to_toc_context(input: TocContextInput): TocContext {
  if (typeof input === 'function') {
    return {
      get items() {
        return input()
      },
    }
  }
  if ('items' in input) return input
  return { items: input }
}

/**
 * Provides the current page's Table of Contents items to nested components
 * such as `::inline-toc`. Pass a getter `() => toc` for reactive page
 * updates, a `TocContext` object, or a static `TocItem[]`.
 */
export function setTocContext(input: TocContextInput): TocContext {
  return setContext(TOC_KEY, to_toc_context(input))
}

/**
 * Reads the current page's Table of Contents context, or `undefined` when
 * called outside a docs page provider.
 */
export function getTocContext(): TocContext | undefined {
  return getContext<TocContext | undefined>(TOC_KEY)
}

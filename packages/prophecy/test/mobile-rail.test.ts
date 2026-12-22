import { describe, expect, it } from 'bun:test'

import {
  flattenToc,
  isModifiedClick,
  MOBILE_RAIL_QUERY,
  scrollToHeading,
  scrollToTop,
} from '../src/docs/shell/scroll-activity'
import type { ScrollActivityHost } from '../src/docs/shell/scroll-activity'

interface _MockScrollHost extends ScrollActivityHost {
  readonly calls: { readonly top: number; readonly behavior: string }[]
}

function make_scroll_host(): _MockScrollHost {
  const calls: { readonly top: number; readonly behavior: string }[] = []

  return {
    calls,
    scrollTo(options) {
      calls.push(options)
    },
  }
}

describe('mobile floating rail helpers', () => {
  it('uses the 40rem mobile breakpoint query', () => {
    expect(MOBILE_RAIL_QUERY).toBe('(width < 40rem)')
  })

  it('flattens nested TOC trees in reading order', () => {
    const flat = flattenToc([
      {
        id: 'intro',
        text: 'Introduction',
        depth: 2,
        children: [
          { id: 'install', text: 'Install', depth: 3 },
          {
            id: 'config',
            text: 'Configuration',
            depth: 3,
            children: [{ id: 'theme', text: 'Theme', depth: 4 }],
          },
        ],
      },
      { id: 'api', text: 'API', depth: 2 },
    ])

    expect(flat.map((entry) => `${entry.depth}:${entry.id}`)).toEqual([
      '2:intro',
      '3:install',
      '3:config',
      '4:theme',
      '2:api',
    ])
  })

  it('scrolls to top via the host scrollTo API and ignores non-host args', () => {
    const host = make_scroll_host()

    scrollToTop(host)
    expect(host.calls).toHaveLength(1)
    expect(host.calls[0]?.top).toBe(0)
    expect(() => {
      scrollToTop({ type: 'click' } as unknown as ScrollActivityHost)
    }).not.toThrow()
  })

  it('smoothly scrolls to headings and updates the URL hash', () => {
    const scrolled: {
      readonly behavior?: string
      readonly block?: string
    }[] = []
    const pushed: string[] = []
    const ok = scrollToHeading('getting-started', {
      window: {
        innerHeight: 800,
        scrollY: 0,
        history: {
          pushState(_data, _unused, url) {
            if (url) pushed.push(url)
          },
        },
        getComputedStyle: () => ({ scrollMarginTop: '24px' }),
      },
      document: {
        documentElement: { scrollHeight: 2000 },
        getElementById(id) {
          if (id !== 'getting-started') return null
          return {
            id,
            getBoundingClientRect: () => ({ top: 420 }),
            scrollIntoView(opts) {
              scrolled.push(opts ?? {})
            },
          }
        },
        addEventListener() {},
        removeEventListener() {},
      },
    })

    expect(ok).toBe(true)
    expect(scrolled).toHaveLength(1)
    expect(scrolled[0]?.block).toBe('start')
    expect(pushed).toEqual(['#getting-started'])
    expect(isModifiedClick({ button: 0 })).toBe(false)
    expect(isModifiedClick({ button: 1 })).toBe(true)
    expect(isModifiedClick({ button: 0, metaKey: true })).toBe(true)
  })
})

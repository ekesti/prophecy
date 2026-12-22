import { describe, expect, it } from 'bun:test'

import {
  flattenToc,
  MOBILE_RAIL_QUERY,
  scrollToTop,
  trackScrollActivity,
} from '../src/docs/shell/scroll-activity'
import type { ScrollActivityHost } from '../src/docs/shell/scroll-activity'

interface _MockScrollHost extends ScrollActivityHost {
  scrollY: number
  readonly calls: { readonly top: number; readonly behavior: string }[]
  emit(type: 'scroll' | 'resize'): void
  listenerCount(type: 'scroll' | 'resize'): number
}

function make_scroll_host(initialY = 0): _MockScrollHost {
  const listeners = new Map<string, Set<() => void>>()
  const calls: { readonly top: number; readonly behavior: string }[] = []

  return {
    scrollY: initialY,
    calls,
    scrollTo(options) {
      calls.push(options)
    },
    addEventListener(type, listener) {
      let set = listeners.get(type)
      if (!set) {
        set = new Set()
        listeners.set(type, set)
      }
      set.add(listener)
    },
    removeEventListener(type, listener) {
      listeners.get(type)?.delete(listener)
    },
    emit(type) {
      for (const listener of listeners.get(type) ?? []) listener()
    },
    listenerCount(type) {
      return listeners.get(type)?.size ?? 0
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

  it('tracks scroll activity, settles after idle delay, and cleans up listeners', async () => {
    const host = make_scroll_host(0)
    const activity: boolean[] = []
    const positions: number[] = []
    const teardown = trackScrollActivity({
      host,
      idleDelay: 25,
      onActivity: (active) => activity.push(active),
      onScroll: (y) => positions.push(y),
    })

    expect(positions).toEqual([0])
    expect(activity).toEqual([])

    host.scrollY = 140
    host.emit('scroll')
    host.scrollY = 260
    host.emit('scroll')

    expect(activity).toEqual([true])
    expect(positions).toEqual([0, 140, 260])

    await new Promise((resolve) => setTimeout(resolve, 45))
    expect(activity).toEqual([true, false])

    host.scrollY = 320
    host.emit('scroll')
    expect(activity).toEqual([true, false, true])

    teardown()
    expect(activity).toEqual([true, false, true, false])
    expect(host.listenerCount('scroll')).toBe(0)
    expect(host.listenerCount('resize')).toBe(0)
  })

  it('scrolls to top via the host scrollTo API', () => {
    const host = make_scroll_host(400)

    scrollToTop(host)
    expect(host.calls).toHaveLength(1)
    expect(host.calls[0]?.top).toBe(0)
  })
})

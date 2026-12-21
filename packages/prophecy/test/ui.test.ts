import { describe, expect, test } from 'bun:test'
import { readFile } from 'node:fs/promises'
import { join } from 'node:path'

import { compile } from 'svelte/compiler'

import { createClipboard, writeClipboard } from '../src/ui/clipboard'
import type { ClipboardHost } from '../src/ui/clipboard'
import {
  createFocusRestorer,
  getFocusable,
  lockBodyScroll,
  trapFocus,
} from '../src/ui/focus-trap'
import type {
  FocusableElement,
  FocusContainer,
  FocusKeyEvent,
  FocusStyleLike,
  FocusTrapHost,
} from '../src/ui/focus-trap'
import { computeScrollFade, scrollFade } from '../src/ui/scroll-fade'
import type {
  ScrollFadeElement,
  ScrollFadeHost,
} from '../src/ui/scroll-fade'
import { escapeJsonLd, jsonLdScriptTag } from '../src/ui/seo-head'

const UI_DIR = join(import.meta.dir, '../src/ui')

interface _MockFocusableOptions {
  readonly id: string
  readonly isConnected?: boolean
  readonly tabIndex?: number
  readonly disabled?: boolean
  readonly hidden?: boolean
  readonly attrs?: Readonly<Record<string, string | null>>
  readonly closestMatches?: readonly string[]
  readonly style?: FocusStyleLike
  readonly rectCount?: number
}

interface _MockFocusable extends FocusableElement {
  readonly id: string
  isConnected: boolean
  focusCount: number
}

function mock_focusable(opts: _MockFocusableOptions): _MockFocusable {
  const attrs = opts.attrs ?? {}
  const matches = new Set(opts.closestMatches ?? [])
  const rectCount = opts.rectCount ?? 1
  const el: _MockFocusable = {
    id: opts.id,
    isConnected: opts.isConnected ?? true,
    tabIndex: opts.tabIndex,
    disabled: opts.disabled,
    hidden: opts.hidden,
    style: opts.style,
    focusCount: 0,
    getAttribute(name: string): string | null {
      return Object.hasOwn(attrs, name) ? (attrs[name] ?? null) : null
    },
    closest(selector: string): unknown {
      return selector
        .split(',')
        .map((part) => part.trim())
        .some((part) => matches.has(part))
        ? {}
        : null
    },
    getClientRects(): { readonly length: number } {
      return { length: rectCount }
    },
    focus(): void {
      el.focusCount += 1
    },
  }

  return el
}

function mock_container(nodes: readonly unknown[]): FocusContainer {
  const set = new Set(nodes)

  return {
    querySelectorAll(): Iterable<unknown> {
      return nodes
    },
    contains(node: unknown): boolean {
      return set.has(node)
    },
  }
}

function mock_key_event(
  key: string,
  shiftKey = false,
): FocusKeyEvent & { prevented: boolean } {
  const event = {
    key,
    shiftKey,
    prevented: false,
    preventDefault(): void {
      event.prevented = true
    },
  }

  return event
}

function mock_host(impl: (text: string) => Promise<void>): ClipboardHost {
  return {
    navigator: {
      clipboard: {
        writeText: impl,
      },
    },
  }
}

describe('ui clipboard helpers', () => {
  test('writeClipboard returns true on success', async () => {
    const written: string[] = []
    const ok = await writeClipboard(
      'hello',
      mock_host(async (text) => {
        written.push(text)
      }),
    )

    expect(ok).toBe(true)
    expect(written).toEqual(['hello'])
  })

  test('writeClipboard returns false when unavailable or rejected', async () => {
    expect(await writeClipboard('x', {})).toBe(false)
    expect(
      await writeClipboard(
        'x',
        mock_host(async () => {
          throw new Error('denied')
        }),
      ),
    ).toBe(false)
  })

  test('createClipboard tracks copied state and resets after timeout', async () => {
    const events: boolean[] = []
    const ctrl = createClipboard({
      resetMs: 25,
      onChange: (next) => events.push(next),
      host: mock_host(async () => {}),
    })

    expect(ctrl.copied).toBe(false)
    expect(await ctrl.copy('abc')).toBe(true)
    expect(ctrl.copied).toBe(true)

    await new Promise((resolve) => setTimeout(resolve, 45))
    expect(ctrl.copied).toBe(false)
    expect(events).toEqual([true, false])
    ctrl.destroy()
  })

  test('createClipboard clears timer on destroy and resets on failure', async () => {
    let fail = false
    const ctrl = createClipboard({
      resetMs: 20,
      host: mock_host(async () => {
        if (fail) throw new Error('blocked')
      }),
    })

    expect(await ctrl.copy('one')).toBe(true)
    expect(ctrl.copied).toBe(true)

    fail = true
    expect(await ctrl.copy('two')).toBe(false)
    expect(ctrl.copied).toBe(false)
    ctrl.destroy()
  })
})

describe('ui focus-trap helpers', () => {
  test('getFocusable returns visible, enabled focusable elements only', () => {
    const first = mock_focusable({ id: 'first', tabIndex: 0 })
    const disabled = mock_focusable({ id: 'disabled', disabled: true })
    const ariaDisabled = mock_focusable({
      id: 'aria-disabled',
      attrs: { 'aria-disabled': 'true' },
    })
    const inertChild = mock_focusable({
      id: 'inert',
      closestMatches: ['[inert]'],
    })
    const negTab = mock_focusable({ id: 'neg', tabIndex: -1 })
    const hiddenProp = mock_focusable({ id: 'hidden-prop', hidden: true })
    const hiddenCss = mock_focusable({
      id: 'hidden-css',
      style: { display: 'none' },
    })
    const invisible = mock_focusable({
      id: 'invisible',
      style: { visibility: 'hidden' },
    })
    const zeroRect = mock_focusable({ id: 'zero-rect', rectCount: 0 })
    const second = mock_focusable({ id: 'second' })
    const container = mock_container([
      first,
      disabled,
      ariaDisabled,
      inertChild,
      negTab,
      hiddenProp,
      hiddenCss,
      invisible,
      zeroRect,
      { notFocusable: true },
      second,
    ])
    const host: FocusTrapHost = {
      getComputedStyle: (el) => el.style ?? {},
    }

    expect(getFocusable(container, host)).toEqual([first, second])
  })

  test('trapFocus wraps forward and backward on boundary items', () => {
    const first = mock_focusable({ id: 'first' })
    const middle = mock_focusable({ id: 'middle' })
    const last = mock_focusable({ id: 'last' })
    const container = mock_container([first, middle, last])
    const doc = { activeElement: last as unknown }
    const host: FocusTrapHost = { document: doc }

    const forward = mock_key_event('Tab', false)

    trapFocus(container, forward, host)
    expect(forward.prevented).toBe(true)
    expect(first.focusCount).toBe(1)

    doc.activeElement = first
    const backward = mock_key_event('Tab', true)

    trapFocus(container, backward, host)
    expect(backward.prevented).toBe(true)
    expect(last.focusCount).toBe(1)

    doc.activeElement = middle
    const innerTab = mock_key_event('Tab', false)

    trapFocus(container, innerTab, host)
    expect(innerTab.prevented).toBe(false)

    const nonTab = mock_key_event('Enter', false)

    trapFocus(container, nonTab, host)
    expect(nonTab.prevented).toBe(false)
  })

  test('trapFocus handles outside focus, container focus, and empty containers', () => {
    const first = mock_focusable({ id: 'first' })
    const last = mock_focusable({ id: 'last' })
    const outside = mock_focusable({ id: 'outside' })
    const container = mock_container([first, last])
    const doc = { activeElement: outside as unknown }
    const host: FocusTrapHost = { document: doc }

    const tabFromOutside = mock_key_event('Tab', false)

    trapFocus(container, tabFromOutside, host)
    expect(tabFromOutside.prevented).toBe(true)
    expect(first.focusCount).toBe(1)

    doc.activeElement = container
    const shiftTabFromContainer = mock_key_event('Tab', true)

    trapFocus(container, shiftTabFromContainer, host)
    expect(shiftTabFromContainer.prevented).toBe(true)
    expect(last.focusCount).toBe(1)

    const empty = mock_container([])
    const tabEmpty = mock_key_event('Tab', false)

    trapFocus(empty, tabEmpty, host)
    expect(tabEmpty.prevented).toBe(true)

    const solo = mock_focusable({ id: 'solo' })
    const soloContainer = mock_container([solo])

    doc.activeElement = solo
    const soloTab = mock_key_event('Tab', false)
    const soloShiftTab = mock_key_event('Tab', true)

    trapFocus(soloContainer, soloTab, host)
    trapFocus(soloContainer, soloShiftTab, host)
    expect(soloTab.prevented).toBe(true)
    expect(soloShiftTab.prevented).toBe(true)
    expect(solo.focusCount).toBe(2)
  })

  test('createFocusRestorer captures, restores, and ignores disconnected elements', () => {
    const trigger = mock_focusable({ id: 'trigger' })
    const other = mock_focusable({ id: 'other' })
    const doc = { activeElement: trigger as unknown }
    const host: FocusTrapHost = { document: doc }
    const restorer = createFocusRestorer(host)

    expect(restorer.restore()).toBe(true)
    expect(trigger.focusCount).toBe(1)
    expect(restorer.restore()).toBe(false)

    doc.activeElement = other
    restorer.capture()
    other.isConnected = false
    expect(restorer.restore()).toBe(false)
    expect(other.focusCount).toBe(0)

    const emptyRestorer = createFocusRestorer({})

    expect(emptyRestorer.restore()).toBe(false)
  })

  test('lockBodyScroll ref-counts stacked locks and restores prior overflow', () => {
    const body = { style: { overflow: 'auto' } }
    const host: FocusTrapHost = { document: { body } }

    const unlockFirst = lockBodyScroll(host)

    expect(body.style.overflow).toBe('hidden')

    const unlockSecond = lockBodyScroll(host)

    expect(body.style.overflow).toBe('hidden')

    unlockFirst()
    expect(body.style.overflow).toBe('hidden')

    // Calling an already-released callback must not release other active locks.
    unlockFirst()
    expect(body.style.overflow).toBe('hidden')

    unlockSecond()
    expect(body.style.overflow).toBe('auto')

    const noop = lockBodyScroll({})

    expect(noop).not.toThrow()
  })
})

describe('ui chrome.css contract', () => {
  test('defines prophecy.ui layer, motion curves, reduced motion, and core classes', async () => {
    const css = await readFile(join(UI_DIR, 'chrome.css'), 'utf8')

    expect(css).toContain('@layer prophecy.ui')
    expect(css).toContain('--p-respond:')
    expect(css).toContain('--p-settle:')
    expect(css).toContain('@media (prefers-reduced-motion: reduce)')
    expect(css).toContain('--p-dur: 0ms;')
    expect(css).toContain('--p-key-dur: 0ms;')
    expect(css).toContain('.p-key')
    expect(css).toContain('.p-key-icon')
    expect(css).toContain('.p-key-field')
    expect(css).toContain('.p-kbd')
    expect(css).toContain('.p-bar-slab')
    expect(css).toContain('.p-footer-slab')
    expect(css).toContain('.p-label')
    expect(css).toContain('.p-sr-only')
    expect(css).toContain('.p-thin-scroll')
    expect(css).toContain('--p-scroll-fade: 28px;')
    expect(css).toContain('[data-scroll-fade]')
    expect(css).toContain('scrollbar-width: none;')
    expect(css).toContain('[data-scroll-fade]::-webkit-scrollbar')
    expect(css).toContain("[data-scroll-fade='left']")
    expect(css).toContain("[data-scroll-fade='right']")
    expect(css).toContain("[data-scroll-fade='both']")
    expect(css).toContain('mask-image: linear-gradient(')
  })
})

describe('ui dropdown.svelte contract', () => {
  test('compiles cleanly with zero warnings and implements WAI-ARIA keyboard + reduced motion', async () => {
    const source = await readFile(join(UI_DIR, 'dropdown.svelte'), 'utf8')
    const clientResult = compile(source, {
      generate: 'client',
      filename: 'dropdown.svelte',
    })
    const serverResult = compile(source, {
      generate: 'server',
      filename: 'dropdown.svelte',
    })

    expect(clientResult.warnings).toEqual([])
    expect(serverResult.warnings).toEqual([])
    expect(source).toContain('aria-haspopup="menu"')
    expect(source).toContain('aria-controls={open ? menuId : undefined}')
    expect(source).toContain("event.key === 'ArrowDown'")
    expect(source).toContain("event.key === 'ArrowUp'")
    expect(source).toContain("new Set(['Enter', ' '])")
    expect(source).toContain('Home:')
    expect(source).toContain('End:')
    expect(source).toContain("event.key === 'Escape'")
    expect(source).toContain("event.key === 'Tab'")
    expect(source).toContain("el.getAttribute('aria-disabled') === 'true'")
    expect(source).toContain('max-width: min(22rem, calc(100vw - 1.5rem));')
    expect(source).toContain('--p-menu-shift')
    expect(source).toContain("readonly placement?: 'bottom' | 'top'")
    expect(source).toContain('data-placement={effectivePlacement}')
    expect(source).toContain('.p-dropdown-menu.is-top')
    expect(source).toContain('bottom: calc(100% + 0.5rem);')
    expect(source).toContain('top: auto;')
    expect(source).toContain('pick_placement')
    expect(source).toContain('border-radius: var(--p-radius-sm, 8px);')
    expect(source).not.toContain('0 16px 40px')
    expect(source).toMatch(
      /@media \(prefers-reduced-motion: reduce\)[\s\S]*\.p-dropdown-caret[\s\S]*transition:\s*none;/,
    )
    expect(source).toMatch(
      /@media \(prefers-reduced-motion: reduce\)[\s\S]*\.p-dropdown-menu[\s\S]*animation:\s*none;[\s\S]*transition:\s*none;/,
    )
  })

  test('tokens.css defines crisp hairline dropdown elevation without muddy shadows', async () => {
    const tokens = await readFile(
      join(import.meta.dir, '../src/docs/styles/tokens.css'),
      'utf8',
    )

    expect(tokens).toContain('--p-menu-bg: var(--p-raised);')
    expect(tokens).toContain('--p-menu-border: var(--p-border-strong);')
    expect(tokens).not.toContain('0 10px 28px')
    expect(tokens).not.toContain('#00000066')
  })
})

interface _MockScrollSurface extends ScrollFadeElement {
  scrollLeft: number
  clientWidth: number
  scrollWidth: number
  firstElementChild: unknown
  readonly styles: Map<string, string>
  readonly scrollListeners: Set<() => void>
  readonly passiveFlags: boolean[]
  emitScroll(): void
}

function mock_scroll_surface(initial: {
  readonly scrollLeft: number
  readonly clientWidth: number
  readonly scrollWidth: number
  readonly firstElementChild?: unknown
}): _MockScrollSurface {
  const styles = new Map<string, string>()
  const scrollListeners = new Set<() => void>()
  const passiveFlags: boolean[] = []

  return {
    scrollLeft: initial.scrollLeft,
    clientWidth: initial.clientWidth,
    scrollWidth: initial.scrollWidth,
    firstElementChild: initial.firstElementChild ?? null,
    dataset: {},
    styles,
    scrollListeners,
    passiveFlags,
    style: {
      setProperty(name: string, value: string | null): void {
        if (value === null) {
          styles.delete(name)
          return
        }
        styles.set(name, value)
      },
      removeProperty(name: string): string {
        const prev = styles.get(name) ?? ''

        styles.delete(name)
        return prev
      },
    },
    addEventListener(type, listener, options): void {
      if (type !== 'scroll') return
      scrollListeners.add(listener)
      passiveFlags.push(Boolean(options?.passive))
    },
    removeEventListener(type, listener): void {
      if (type === 'scroll') scrollListeners.delete(listener)
    },
    emitScroll(): void {
      for (const listener of scrollListeners) listener()
    },
  }
}

interface _ObserverHarness {
  readonly host: ScrollFadeHost
  readonly observedResize: Set<unknown>
  readonly observedMutation: Set<unknown>
  readonly disconnected: { resize: boolean; mutation: boolean }
  triggerResize(): void
  triggerMutation(): void
}

function mock_scroll_observers(): _ObserverHarness {
  const observedResize = new Set<unknown>()
  const observedMutation = new Set<unknown>()
  const disconnected = { resize: false, mutation: false }
  let resizeCb: (() => void) | undefined
  let mutationCb: (() => void) | undefined

  class MockResizeObserver {
    constructor(cb: () => void) {
      resizeCb = cb
    }
    observe(target: unknown): void {
      observedResize.add(target)
    }
    unobserve(target: unknown): void {
      observedResize.delete(target)
    }
    disconnect(): void {
      disconnected.resize = true
      observedResize.clear()
    }
  }

  class MockMutationObserver {
    constructor(cb: () => void) {
      mutationCb = cb
    }
    observe(target: unknown): void {
      observedMutation.add(target)
    }
    disconnect(): void {
      disconnected.mutation = true
      observedMutation.clear()
    }
  }

  return {
    host: {
      ResizeObserver: MockResizeObserver,
      MutationObserver: MockMutationObserver,
    },
    observedResize,
    observedMutation,
    disconnected,
    triggerResize: () => resizeCb?.(),
    triggerMutation: () => mutationCb?.(),
  }
}

describe('ui scroll-fade helper and scrollable surface contracts', () => {
  test('computeScrollFade reports none, right, left, and both states accurately', () => {
    expect(computeScrollFade(0, 400, 400)).toBe('none')
    expect(computeScrollFade(0, 240, 420)).toBe('right')
    expect(computeScrollFade(80, 240, 420)).toBe('both')
    expect(computeScrollFade(180, 240, 420)).toBe('left')
    expect(computeScrollFade(1, 240, 241)).toBe('none')
    expect(computeScrollFade(0, 0, 420)).toBe('none')
  })

  test('scrollFade updates reactively on mount, scroll, resize, child mutations, and cleans up', () => {
    const firstChild = { tag: 'svg-initial' }
    const nextChild = { tag: 'svg-hydrated' }
    const surface = mock_scroll_surface({
      scrollLeft: 0,
      clientWidth: 240,
      scrollWidth: 420,
      firstElementChild: firstChild,
    })
    const harness = mock_scroll_observers()

    const cleanup = scrollFade(32, harness.host)(surface)

    expect(surface.styles.get('--p-scroll-fade')).toBe('32px')
    expect(surface.dataset.scrollFade).toBe('right')
    expect(surface.passiveFlags).toEqual([true])
    expect(harness.observedResize.has(surface)).toBe(true)
    expect(harness.observedResize.has(firstChild)).toBe(true)
    expect(harness.observedMutation.has(surface)).toBe(true)

    surface.scrollLeft = 90
    surface.emitScroll()
    expect(surface.dataset.scrollFade).toBe('both')

    surface.scrollLeft = 180
    surface.emitScroll()
    expect(surface.dataset.scrollFade).toBe('left')

    surface.scrollWidth = 240
    surface.scrollLeft = 0
    harness.triggerResize()
    expect(surface.dataset.scrollFade).toBe('none')

    surface.firstElementChild = nextChild
    surface.scrollWidth = 500
    harness.triggerMutation()
    expect(harness.observedResize.has(firstChild)).toBe(false)
    expect(harness.observedResize.has(nextChild)).toBe(true)
    expect(surface.dataset.scrollFade).toBe('right')

    cleanup()
    expect(surface.scrollListeners.size).toBe(0)
    expect(harness.disconnected).toEqual({ resize: true, mutation: true })
    expect(surface.dataset.scrollFade).toBeUndefined()
    expect(surface.styles.has('--p-scroll-fade')).toBe(false)

    const optSurface = mock_scroll_surface({
      scrollLeft: 0,
      clientWidth: 300,
      scrollWidth: 300,
    })
    const optCleanup = scrollFade({ size: 24 }, {})(optSurface)

    expect(optSurface.styles.get('--p-scroll-fade')).toBe('24px')
    expect(optSurface.dataset.scrollFade).toBe('none')
    optCleanup()
  })

  test('prose-pre, prose-table, code-group, tabs, file-tree, dropdown, and chapter compile cleanly and unify on scrollFade without native horizontal scrollbars', async () => {
    const docsDir = join(import.meta.dir, '../src/docs')
    const [
      codeGroupSource,
      tabsSource,
      prosePreSource,
      proseTableSource,
      fileTreeSource,
      dropdownSource,
      chapterSource,
      proseCss,
    ] = await Promise.all([
      readFile(join(docsDir, 'components/mdc/code-group.svelte'), 'utf8'),
      readFile(join(docsDir, 'components/mdc/tabs.svelte'), 'utf8'),
      readFile(join(docsDir, 'components/prose/prose-pre.svelte'), 'utf8'),
      readFile(
        join(docsDir, 'components/prose/prose-table.svelte'),
        'utf8',
      ),
      readFile(join(docsDir, 'components/mdc/file-tree.svelte'), 'utf8'),
      readFile(join(UI_DIR, 'dropdown.svelte'), 'utf8'),
      readFile(join(docsDir, 'components/landing/chapter.svelte'), 'utf8'),
      readFile(join(docsDir, 'styles/prose.css'), 'utf8'),
    ])

    for (const [filename, source] of [
      ['code-group.svelte', codeGroupSource],
      ['tabs.svelte', tabsSource],
      ['prose-pre.svelte', prosePreSource],
      ['prose-table.svelte', proseTableSource],
      ['file-tree.svelte', fileTreeSource],
      ['dropdown.svelte', dropdownSource],
      ['chapter.svelte', chapterSource],
    ] as const) {
      expect(
        compile(source, { generate: 'client', filename }).warnings,
      ).toEqual([])
      expect(
        compile(source, { generate: 'server', filename }).warnings,
      ).toEqual([])
    }

    for (const source of [codeGroupSource, tabsSource]) {
      expect(source).toContain('{@attach scrollFade(28)}')
      expect(source).toContain('scrollTabIntoView')
      expect(source).not.toContain('ResizeObserver')
      expect(source).not.toContain('computeTabFade')
      expect(source).not.toContain('data-fade=')
    }

    expect(prosePreSource).toContain('{@attach scrollFade(32)}')
    expect(prosePreSource).toMatch(
      /class="p-mermaid-stage"[\s\S]*\{@attach scrollFade\(32\)\}/,
    )
    expect(proseTableSource).toContain('{@attach scrollFade(28)}')
    expect(fileTreeSource).toContain('{@attach scrollFade(28)}')
    expect(dropdownSource).toContain('{@attach scrollFade(24)}')

    expect(proseCss).toContain('scrollbar-width: none;')
    expect(proseCss).not.toContain('scrollbar-width: thin;')
    expect(proseCss).not.toContain('data-fade=')
    expect(proseCss).toContain('.p-code pre {')
    expect(prosePreSource).toContain('.p-code .p-code-pre :global(> code)')
    expect(prosePreSource).toContain('border: 0;')
    expect(prosePreSource).toContain('box-shadow: none;')
    expect(chapterSource).toContain(':where(:not(pre)) > code')
    expect(chapterSource).not.toContain(':global(> :is(p, ul, ol) code)')
    expect(chapterSource).toContain(':is(.p-feature, .p-directory)')
    expect(chapterSource).not.toContain('[data-wide]')
  })
})

describe('docs nav-rail.svelte zero-CLS contract', () => {
  test('compiles cleanly with zero warnings and uses pure CSS container queries without post-mount DOM measurement', async () => {
    const source = await readFile(
      join(import.meta.dir, '../src/docs/shell/nav-rail.svelte'),
      'utf8',
    )
    const clientResult = compile(source, {
      generate: 'client',
      filename: 'nav-rail.svelte',
    })
    const serverResult = compile(source, {
      generate: 'server',
      filename: 'nav-rail.svelte',
    })

    expect(clientResult.warnings).toEqual([])
    expect(serverResult.warnings).toEqual([])
    expect(source).not.toContain('ResizeObserver')
    expect(source).not.toContain('getBoundingClientRect')
    expect(source).not.toContain('p-topnav-probe')
    expect(source).not.toContain('visibleCount')
    expect(source).toContain('buildHeaderNavLayout')
    expect(source).toContain('container: p-nav / inline-size')
    expect(source).toContain('@container p-nav (width < 26rem)')
    expect(source).toContain('@container p-nav (width < 18rem)')
    expect(source).toContain('@container p-bar (width < 48rem)')
    expect(source).toContain('p-nav-more-from-medium')
    expect(source).toContain('p-nav-more-from-compact')
    expect(source).not.toContain('--p-key-field-gap')
    expect(source).not.toContain('LocaleSwitcher')
    expect(source).not.toContain('p-locale-trigger')
  })
})

describe('docs site-footer.svelte & locale-switcher.svelte contract', () => {
  test('compiles cleanly with zero warnings and mounts upward LocaleSwitcher in footer', async () => {
    const shellDir = join(import.meta.dir, '../src/docs/shell')
    const [footerSource, localeSource] = await Promise.all([
      readFile(join(shellDir, 'site-footer.svelte'), 'utf8'),
      readFile(join(shellDir, 'locale-switcher.svelte'), 'utf8'),
    ])

    for (const [filename, source] of [
      ['site-footer.svelte', footerSource],
      ['locale-switcher.svelte', localeSource],
    ] as const) {
      expect(
        compile(source, { generate: 'client', filename }).warnings,
      ).toEqual([])
      expect(
        compile(source, { generate: 'server', filename }).warnings,
      ).toEqual([])
    }

    expect(footerSource).toContain('LocaleSwitcher')
    expect(footerSource).toContain('placement="top"')
    expect(footerSource).toContain('languages.length > 1')
    expect(localeSource).toContain("readonly placement?: 'bottom' | 'top'")
    expect(localeSource).toContain('{placement}')
  })
})

describe('ui seo-head helpers', () => {
  test('escapeJsonLd escapes script-breaking and line-separator characters', () => {
    const out = escapeJsonLd({
      headline: '</script><img src=x onerror=1>&\u2028\u2029',
    })

    expect(out).not.toContain('</script>')
    expect(out).not.toContain('<')
    expect(out).not.toContain('>')
    expect(out).not.toContain('&')
    expect(out).toContain('\\u003c/script\\u003e')
    expect(out).toContain('\\u0026')
    expect(out).toContain('\\u2028')
    expect(out).toContain('\\u2029')
  })

  test('jsonLdScriptTag wraps payloads and omits empty input', () => {
    expect(jsonLdScriptTag(undefined)).toBe('')
    const tag = jsonLdScriptTag({
      '@context': 'https://schema.org',
      'name': 'Prophecy',
    })

    expect(tag).toBe(
      '<script type="application/ld+json">{"@context":"https://schema.org","name":"Prophecy"}</script>',
    )
  })
})

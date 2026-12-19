import { describe, expect, test } from 'bun:test'
import { readFile } from 'node:fs/promises'
import { join } from 'node:path'

import { createClipboard, writeClipboard } from '#src/ui/clipboard.ts'
import type { ClipboardHost } from '#src/ui/clipboard.ts'
import { escapeJsonLd, jsonLdScriptTag } from '#src/ui/seo-head.ts'

const UI_DIR = join(import.meta.dir, '../src/ui')

function mockHost(impl: (text: string) => Promise<void>): ClipboardHost {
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
      mockHost(async (text) => {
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
        mockHost(async () => {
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
      host: mockHost(async () => {}),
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
      host: mockHost(async () => {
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

describe('ui chrome.css contract', () => {
  test('defines prophecy.ui layer, motion curves, and core classes', async () => {
    const css = await readFile(join(UI_DIR, 'chrome.css'), 'utf8')

    expect(css).toContain('@layer prophecy.ui')
    expect(css).toContain('--p-respond:')
    expect(css).toContain('--p-settle:')
    expect(css).toContain('.p-key')
    expect(css).toContain('.p-key-icon')
    expect(css).toContain('.p-key-field')
    expect(css).toContain('.p-kbd')
    expect(css).toContain('.p-bar-slab')
    expect(css).toContain('.p-footer-slab')
    expect(css).toContain('.p-label')
    expect(css).toContain('.p-sr-only')
    expect(css).toContain('.p-thin-scroll')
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

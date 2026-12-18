import { describe, expect, it } from 'bun:test'

import { Path2D, createCanvas } from '@napi-rs/canvas'

import {
  format_ids,
  formats,
  limits,
  link,
  original,
  parse_design,
} from '#lib/postcard/design.ts'
import type { Design } from '#lib/postcard/design.ts'
import {
  headline,
  layout,
  picture,
  standalone,
} from '#lib/postcard/print.ts'

describe('postcard links', () => {
  it('keeps default URLs short and preserves empty and multiline fields', () => {
    expect(link(original)).toBe('/postcard')
    const design: Design = {
      format: 'portrait',
      scene: 'vault',
      title: 'One & two\n#03',
      caption: '',
      imprint: 'ekesti.org/postcard',
      stock: 'ink',
      stamp: false,
      zoom: 125,
    }
    for (const path of [
      '/postcard',
      '/postcard/image.png',
      '/postcard/image.svg',
    ]) {
      const url = new URL(link(design, path), 'https://ekesti.org')
      expect(url.pathname).toBe(path)
      expect(parse_design(url.searchParams)).toEqual(design)
    }
  })

  it('only accepts known assets, sizes and bounded print settings', () => {
    const query = new URLSearchParams({
      format: '100000x100000',
      scene: 'constructor',
      stock: 'red',
      zoom: 'NaN',
    })
    expect(parse_design(query)).toEqual(original)
    query.set('title', 'A'.repeat(500))
    query.set('zoom', '300')
    expect(parse_design(query).title).toHaveLength(limits.title)
    expect(parse_design(query).zoom).toBe(160)
    query.set('zoom', '-1')
    expect(parse_design(query).zoom).toBe(100)
  })
})

describe('postcard composition', () => {
  for (const format of format_ids) {
    it(`fits the vector aperture inside the ${format} stock`, () => {
      const { width, height } = formats[format]
      const design = { ...original, format }
      const page = layout(design)
      const frame = page.window
      expect(page.width / page.height).toBeCloseTo(width / height)
      expect(frame.left + frame.width).toBeLessThan(page.width)
      expect(frame.top + frame.height).toBeLessThan(page.height)
      const pen = createCanvas(1, 1).getContext('2d')
      const mask = new Path2D(picture(design, frame).path)
      expect(pen.isPointInPath(mask, 0, 0)).toBe(false)
      expect(
        pen.isPointInPath(mask, frame.width / 2, frame.height / 2),
      ).toBe(true)
    })
  }

  it('keeps title lines editable and embeds the font without flattening', () => {
    const pen = createCanvas(1, 1).getContext('2d')
    const title = headline(pen, original.title, layout(original).title)
    expect(title.lines).toEqual(['SYNTHETIC', 'ECOLOGY'])
    const source = standalone(
      '<svg><defs></defs><text>Lab</text></svg>',
      'data:font/woff2;base64,AAAA',
    )
    expect(source).toContain('@font-face')
    expect(source).toContain('data:font/woff2;base64,AAAA')
    expect(source).toContain('<text>Lab</text>')
  })
})

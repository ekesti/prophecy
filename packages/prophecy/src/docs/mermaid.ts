import { createHash } from 'node:crypto'

import { renderMermaidSVG } from 'beautiful-mermaid'

const MERMAID_RENDER_OPTIONS = {
  bg: 'var(--p-mermaid-bg)',
  fg: 'var(--p-fg)',
  line: 'var(--p-mermaid-line)',
  accent: 'var(--p-accent)',
  muted: 'var(--p-fg-muted)',
  surface: 'var(--p-mermaid-surface)',
  border: 'var(--p-mermaid-border)',
  font: 'system-ui, sans-serif',
  padding: 18,
  layerSpacing: 36,
  transparent: true,
} as const

const STYLE_BLOCK_RE = /<style>[\s\S]*?<\/style>\s*/g
const WIDTH_ATTR_RE = /\bwidth="([0-9.]+)"/
const ID_ATTR_RE = /\bid="([^"]+)"/g
const ID_REF_RE = /(url\(#|(?:xlink:)?href="#)([^")]+)([")])/g

function diagram_prefix(source: string): string {
  const digest = createHash('sha256')
    .update(source)
    .digest('hex')
    .slice(0, 8)
  return `p-mmd-${digest}-`
}

function scope_svg_ids(svg: string, prefix: string): string {
  const ids = new Set<string>()
  for (const [, id] of svg.matchAll(ID_ATTR_RE)) {
    if (id) ids.add(id)
  }
  if (ids.size === 0) return svg

  return svg
    .replace(ID_ATTR_RE, (full, id: string) =>
      ids.has(id) ? `id="${prefix}${id}"` : full,
    )
    .replace(ID_REF_RE, (full, open: string, id: string, close: string) =>
      ids.has(id) ? `${open}${prefix}${id}${close}` : full,
    )
}

function append_width_var(
  style: string,
  width: string | undefined,
): string {
  if (!width) return style
  const sep = style && !style.endsWith(';') ? ';' : ''
  return `${style}${sep}--p-mmd-w:${width}px`
}

function decorate_svg_root(svg: string): string {
  const width = WIDTH_ATTR_RE.exec(svg)?.[1]

  return svg.replace(/<svg\b([^>]*)>/, (_full, raw_attrs: string) => {
    const has_style = /\bstyle="([^"]*)"/.test(raw_attrs)
    const attrs = has_style
      ? raw_attrs.replace(
          /\bstyle="([^"]*)"/,
          (_m, style: string) =>
            `style="${append_width_var(style, width)}"`,
        )
      : `${raw_attrs}${width ? ` style="--p-mmd-w:${width}px"` : ''}`

    return `<svg class="p-mermaid-svg" role="img"${attrs}>`
  })
}

/**
 * Renders a Mermaid diagram to an inline, theme-aware SVG at build time
 * using `beautiful-mermaid` (zero DOM, zero client JS). Strips external
 * Google Fonts `@import` and global `<style>` blocks, scopes SVG element
 * IDs per diagram, and returns `undefined` when a diagram type or syntax is
 * unsupported so the component can fall back cleanly to displaying the
 * Mermaid source.
 */
export function render_mermaid_svg(source: string): string | undefined {
  const trimmed = source.trim()
  if (!trimmed) return undefined

  try {
    const raw_svg = renderMermaidSVG(trimmed, MERMAID_RENDER_OPTIONS)
    const stripped = raw_svg.replace(STYLE_BLOCK_RE, '')
    const scoped = scope_svg_ids(stripped, diagram_prefix(trimmed))
    return decorate_svg_root(scoped)
  } catch {
    return undefined
  }
}

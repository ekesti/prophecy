import { type Design, formats, scenes } from './design'

export interface Metrics {
  font: string
  measureText(text: string): { width: number }
}

type _Box = { left: number; top: number; width: number; height: number }
export const PAPER = '#e6dfd1'
export const INK = '#171614'

export function standalone(svg: string, font: string) {
  const face = `<style>@font-face{font-family:'Archivo Variable';font-weight:100 900;src:url('${font}') format('woff2')}</style>`
  return svg.replace('<defs>', `<defs>${face}`)
}

export function palette(design: Design) {
  const dark = design.stock === 'ink'
  const scene = scenes[design.scene]
  return {
    ground: dark ? INK : PAPER,
    type: dark ? PAPER : INK,
    accent: dark ? scene.light : scene.ink,
  }
}

function wrap(pen: Metrics, text: string, width: number): string[] {
  const lines: string[] = []
  for (const word of text.trim().split(/\s+/)) {
    const last = lines.at(-1)
    const next = `${last} ${word}`
    if (last && pen.measureText(next).width <= width) {
      lines[lines.length - 1] = next
    } else {
      lines.push(word)
    }
  }
  return lines
}

function balance(pen: Metrics, text: string, count: number) {
  let high = Math.ceil(pen.measureText(text).width)
  let low = 0
  while (high - low > 1) {
    const middle = Math.floor((low + high) / 2)
    if (wrap(pen, text, middle).length > count) low = middle
    else high = middle
  }
  return wrap(pen, text, high)
}

export function headline(pen: Metrics, text: string, box: _Box) {
  const title = text.trim().toUpperCase()
  pen.font = '900 100px "Archivo Variable"'
  const rows = title.includes('\n')
    ? title
        .split(/\n+/)
        .map((row) => row.trim())
        .filter(Boolean)
    : wrap(pen, title, 650)
  const lines = rows.length > 3 ? balance(pen, title, 3) : rows
  const widest = Math.max(
    ...lines.map((row) => pen.measureText(row).width),
    1,
  )
  const size = Math.min(
    box.height / (lines.length * 0.85),
    (box.width * 145) / widest,
    164,
  )
  const scale = Math.min(0.83, (box.width * 100) / (widest * size))
  const top = box.top + (box.height - lines.length * size * 0.85) / 2
  return { lines, size, top, scale }
}

export function fit(pen: Metrics, text: string, width: number) {
  return Math.min(1, width / Math.max(1, pen.measureText(text).width))
}

export function description(pen: Metrics, text: string, box: _Box) {
  let size = 27
  pen.font = `480 ${size}px "Archivo Variable"`
  let rows = wrap(pen, text, box.width)
  while (rows.length * size * 1.25 > box.height && size > 12) {
    size -= 1
    pen.font = `480 ${size}px "Archivo Variable"`
    rows = wrap(pen, text, box.width)
  }
  const lines = balance(pen, text, rows.length).map((row, index) => ({
    text: row,
    baseline: box.top + size * (0.85 + index * 1.25),
    scale: fit(pen, row, box.width),
  }))
  return { size, lines }
}

function aperture(width: number, height: number, cut: number) {
  const middle = height / 2
  const inset = (cut * 11) / middle
  return `M${cut + 9} 0 H${width - 18} Q${width} 0 ${width} 18
    V${height - 18} Q${width} ${height} ${width - 18} ${height}
    H${cut + 9} Q${cut} ${height} ${cut - inset} ${height - 11}
    L${inset} ${middle + 11} Q0 ${middle} ${inset} ${middle - 11}
    L${cut - inset} 11 Q${cut} 0 ${cut + 9} 0Z`
}

export function picture(design: Design, box: _Box) {
  const { width, height } = box
  const cut = Math.min(height * 0.3, width * 0.26)
  const scale = (Math.max(width / 820, height / 555) * design.zoom) / 100
  const shift = (design.zoom - 100) / 100
  const offset = (width - scale * 820) / 2 - 86 * shift * scale
  const rise = (height - scale * 555) / 2 + 75 * shift * scale
  const [left, top] = {
    outpost: [539, 101],
    vault: [643, 173],
    relay: [624, 87],
  }[design.scene]
  const visible =
    (left + 114) * scale + offset <= width && (top - 54) * scale + rise >= 0
  return {
    cut,
    path: aperture(width, height, cut),
    transform: `translate(${offset} ${rise}) scale(${scale})`,
    marker: visible ? `translate(${left} ${top})` : null,
  }
}

export function layout(design: Design) {
  const format = formats[design.format]
  const stacked = format.width <= format.height
  const scale = stacked ? format.width / 900 : format.height / 630
  const width = format.width / scale
  const height = format.height / scale
  const edge = width * (design.format === 'banner' ? 0.46 : 0.435)
  const boxes = stacked
    ? {
        window: {
          left: 36,
          top: 120,
          width: width - 72,
          height: height - 435,
        },
        title: { left: 48, top: height - 274, width: 430, height: 218 },
        caption: { left: 520, top: height - 257, width: 328, height: 143 },
        imprint: { left: 520, top: height - 90, width: 328 },
        stamp: { left: width - 135, top: 118 },
      }
    : {
        window: {
          left: edge,
          top: 32,
          width: width - edge - 32,
          height: height - 64,
        },
        title: { left: 50, top: 138, width: edge - 78, height: 218 },
        caption: { left: 52, top: 395, width: edge - 102, height: 111 },
        imprint: { left: 52, top: 545, width: edge - 84 },
        stamp: { left: edge + 103, top: 489 },
      }
  return { ...boxes, width, height, format }
}

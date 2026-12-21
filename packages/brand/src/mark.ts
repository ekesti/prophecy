import { EKESTI_PALETTE } from '#src/palette'

/**
 * The Ekesti mark from the source vectors: the E with the K cut as a notch,
 * in a 248 × 160 plate space.
 */
export const EKESTI_MARK =
  'M233.419 0C238.604 5.22991e-10 241.197 -3.06606e-05 242.735 0.675781C246.327 2.25409 248.245 6.20448 247.263 10.0029C246.842 11.6295 245.238 13.667 242.029 17.7412L197.005 74.9141C195.977 76.2194 195.463 76.8724 195.159 77.5518C194.463 79.1095 194.463 80.8905 195.159 82.4482C195.463 83.1276 195.977 83.7806 197.005 85.0859L242.029 142.259C245.238 146.333 246.842 148.37 247.263 149.997C248.245 153.796 246.327 157.746 242.735 159.324C241.197 160 238.604 160 233.419 160H10.96C8.20648 160 6.8295 160 5.70801 159.665C3.12684 158.893 1.1069 156.873 0.334961 154.292C-0.000360818 153.171 0 151.794 0 149.04V25.5615C0 24.5483 -0.000298286 24.0413 0.0605469 23.5508C0.199006 22.4346 0.571515 21.3601 1.15332 20.3975C1.409 19.9745 1.72271 19.5763 2.34961 18.7803L13.8486 4.17871C14.7176 3.07536 15.1519 2.52346 15.6484 2.07324C16.7808 1.04649 18.1842 0.365691 19.6914 0.111328C20.3523 -0.000160929 21.0546 0 22.459 0H233.419ZM26.6162 12C25.9322 12 25.5898 11.9998 25.2656 12.0352C23.8849 12.1858 22.5993 12.811 21.6279 13.8037C21.3999 14.0368 21.1882 14.3059 20.7656 14.8438L13.5898 23.9766C13.2859 24.3634 13.1336 24.557 13.001 24.7568C12.4383 25.6045 12.1008 26.5815 12.0195 27.5957C12.0004 27.8348 12 28.0813 12 28.5732V140.56C12 141.898 12.0002 142.567 12.1064 143.124C12.5676 145.542 14.4584 147.432 16.876 147.894C17.4331 148 18.1025 148 19.4404 148H116.56C117.897 148 118.567 148 119.124 147.894C121.542 147.432 123.432 145.542 123.894 143.124C124 142.567 124 141.898 124 140.56V122.44C124 121.103 124 120.433 123.894 119.876C123.432 117.458 121.542 115.568 119.124 115.106C118.567 115 117.898 115 116.56 115H52.4805C52.0344 115 51.8107 115 51.625 114.965C50.8193 114.811 50.1889 114.181 50.0352 113.375C49.9997 113.189 50 112.966 50 112.52V97.4805C50 97.0344 49.9997 96.8107 50.0352 96.625C50.1889 95.8193 50.8193 95.1889 51.625 95.0352C51.8107 94.9997 52.0344 95 52.4805 95H112.56C113.897 95 114.567 94.9998 115.124 94.8936C117.542 94.4324 119.432 92.5415 119.894 90.124C120 89.5669 120 88.8975 120 87.5596V72.4404C120 71.1025 120 70.4331 119.894 69.876C119.432 67.4585 117.542 65.5676 115.124 65.1064C114.567 65.0002 113.897 65 112.56 65H52.4805C52.0344 65 51.8107 65.0003 51.625 64.9648C50.8193 64.8111 50.1889 64.1807 50.0352 63.375C49.9997 63.1893 50 62.9656 50 62.5195V47.4805C50 47.0344 49.9997 46.8107 50.0352 46.625C50.1889 45.8193 50.8193 45.1889 51.625 45.0352C51.8107 44.9997 52.0344 45 52.4805 45H116.56C117.897 45 118.567 44.9998 119.124 44.8936C121.542 44.4324 123.432 42.5415 123.894 40.124C124 39.5669 124 38.8975 124 37.5596V19.4404C124 18.1025 124 17.4331 123.894 16.876C123.432 14.4584 121.542 12.5676 119.124 12.1064C118.567 12.0002 117.898 12 116.56 12H26.6162Z'

/**
 * Intrinsic dimensions of the Ekesti mark in vector units.
 */
export const EKESTI_MARK_SIZE = { width: 248, height: 160 } as const

/**
 * Intrinsic width-to-height ratio (`248 / 160 = 1.55`) of the Ekesti mark.
 */
export const EKESTI_MARK_ASPECT =
  EKESTI_MARK_SIZE.width / EKESTI_MARK_SIZE.height

const DEFAULT_FAVICON_STROKE = 'rgba(230, 223, 209, 0.22)'
const DEFAULT_BADGE_PADDING = 20
const DEFAULT_BADGE_RADIUS = 56
const DEFAULT_STROKE_WIDTH = 8

export interface EkestiMarkSvgOptions {
  /**
   * Fill color of the Ekesti mark path. Defaults to `'currentColor'`.
   */
  readonly fill?: string
  /**
   * Optional badge background fill. When set, wraps the mark in a rounded
   * `<rect>` badge.
   */
  readonly bg?: string
  /**
   * Corner radius for the badge `<rect>` in vector units. Defaults to `56`
   * when `bg` is set.
   */
  readonly radius?: number
  /**
   * Padding around the mark in vector units. Defaults to `20` when `bg` is
   * set, otherwise `0`.
   */
  readonly padding?: number
  /**
   * Optional badge outline stroke color (used for dark-tab contrast).
   */
  readonly stroke?: string
  /**
   * Stroke width for the badge outline in vector units. Defaults to `8`
   * when `stroke` is set.
   */
  readonly strokeWidth?: number
  /**
   * Forces a square `viewBox` centered around the mark. Defaults to `true`
   * when `bg` is set, otherwise `false`.
   */
  readonly square?: boolean
}

function encode_svg_data_uri(svg: string): string {
  return `data:image/svg+xml,${encodeURIComponent(svg)}`
}

function resolve_stroke(options: EkestiMarkSvgOptions): {
  readonly attr: string
  readonly width: number
} {
  if (!options.stroke) return { attr: '', width: 0 }
  const width = options.strokeWidth ?? DEFAULT_STROKE_WIDTH

  return {
    attr: ` stroke="${options.stroke}" stroke-width="${width}"`,
    width,
  }
}

function build_badge_rect(
  width: number,
  height: number,
  options: EkestiMarkSvgOptions,
): string {
  if (!options.bg) return ''
  const stroke = resolve_stroke(options)
  const inset = stroke.width / 2
  const radius = options.radius ?? DEFAULT_BADGE_RADIUS
  const rectW = width - stroke.width
  const rectH = height - stroke.width

  return `<rect x="${inset}" y="${inset}" width="${rectW}" height="${rectH}" rx="${radius}" fill="${options.bg}"${stroke.attr}/>`
}

function build_mark_path(tx: number, ty: number, fill: string): string {
  const transform =
    tx !== 0 || ty !== 0 ? ` transform="translate(${tx} ${ty})"` : ''

  return `<path${transform} fill="${fill}" fill-rule="evenodd" d="${EKESTI_MARK}"/>`
}

function resolve_view_box(options: EkestiMarkSvgOptions): {
  readonly width: number
  readonly height: number
} {
  const hasBadge = Boolean(options.bg)
  const fallbackPad = hasBadge ? DEFAULT_BADGE_PADDING : 0
  const padding = options.padding ?? fallbackPad
  const width = EKESTI_MARK_SIZE.width + padding * 2
  const square = options.square ?? hasBadge
  const height = square ? width : EKESTI_MARK_SIZE.height + padding * 2

  return { width, height }
}

/**
 * Generates a standalone `<svg>` markup string for the Ekesti mark,
 * optionally framed inside a rounded ink badge.
 */
export function ekestiMarkSvg(options: EkestiMarkSvgOptions = {}): string {
  const { width, height } = resolve_view_box(options)
  const tx = (width - EKESTI_MARK_SIZE.width) / 2
  const ty = (height - EKESTI_MARK_SIZE.height) / 2
  const badge = build_badge_rect(width, height, options)
  const path = build_mark_path(tx, ty, options.fill ?? 'currentColor')

  return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${width} ${height}">${badge}${path}</svg>`
}

/**
 * Generates a `data:image/svg+xml` URI for the Ekesti favicon: a crisp
 * `#171614` rounded ink badge with the `#e6dfd1` paper mark and a subtle
 * edge stroke so it reads cleanly on both light and dark browser tabs.
 */
export function ekestiFaviconDataUri(
  options: EkestiMarkSvgOptions = {},
): string {
  const svg = ekestiMarkSvg({
    fill: EKESTI_PALETTE.paper,
    bg: EKESTI_PALETTE.ink,
    radius: DEFAULT_BADGE_RADIUS,
    padding: DEFAULT_BADGE_PADDING,
    stroke: DEFAULT_FAVICON_STROKE,
    strokeWidth: DEFAULT_STROKE_WIDTH,
    square: true,
    ...options,
  })

  return encode_svg_data_uri(svg)
}

/**
 * Generates a `data:image/svg+xml` URI of the bare Ekesti mark suitable for
 * CSS `mask-image` tinted logos (`site.logo`) or `<img>` sources.
 */
export function ekestiLogoDataUri(
  options: EkestiMarkSvgOptions = {},
): string {
  const svg = ekestiMarkSvg({
    fill: EKESTI_PALETTE.ink,
    ...options,
  })

  return encode_svg_data_uri(svg)
}

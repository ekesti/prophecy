/**
 * Pure data model and chart/table math for `::benchmark`,
 * `::benchmark-table`, and `::benchmark-meta`. Shared between SSR and
 * client rendering, and unit-tested independently of Svelte.
 */

export type BenchmarkScale = 'linear' | 'log'
export type BenchmarkDirection = 'lower' | 'higher'
export type BenchmarkRole = 'primary' | 'secondary' | 'tertiary' | 'default'
export type BenchmarkColorMap = Readonly<Record<string, string>>

const NAMED_COLORS: Readonly<Record<string, string>> = {
  accent: 'var(--p-accent)',
  orange: 'var(--p-accent)',
  blue: 'var(--p-tone-note)',
  green: 'var(--p-tone-tip)',
  purple: 'var(--p-tone-important)',
  amber: 'var(--p-tone-warning)',
  red: 'var(--p-tone-caution)',
}

export function resolve_series_color(
  fw: string,
  colors?: BenchmarkColorMap,
): string | undefined {
  const token = colors?.[fw]

  if (!token) return undefined
  return NAMED_COLORS[token] ?? undefined
}

export interface BenchmarkMetric {
  readonly id: string
  readonly label: string
  readonly short?: string
  readonly unit: string
  readonly better: BenchmarkDirection
  readonly group: string
  readonly note?: string
  readonly source?: string
}

export interface BenchmarkTableSpec {
  readonly id: string
  readonly title: string
  readonly lead?: string
  readonly metrics: readonly BenchmarkMetric[]
}

export interface BenchmarkSize {
  readonly rows: number
  readonly scenario?: string
  readonly elements?: number
  readonly label: string
  readonly short: string
  readonly tab?: string
  readonly note?: string
  readonly culling?: readonly string[]
  readonly diagnostic?: string
  readonly noisy?: Readonly<Record<string, readonly string[]>>
  readonly values: Readonly<Record<string, readonly (number | null)[]>>
  readonly headroom?: Readonly<Record<string, readonly (number | null)[]>>
}

export interface BenchmarkHost {
  readonly cpu?: string
  readonly gpu?: string
  readonly memory?: string
  readonly os?: string
  readonly kernel?: string
  readonly governor?: string
}

export interface BenchmarkFrameworkVersion {
  readonly crate?: string
  readonly source?: string
  readonly version: string
}

export interface BenchmarkRun {
  readonly id?: string
  readonly started?: string
  readonly scenario?: string
  readonly hz?: number
  readonly output?: { readonly width: number; readonly height: number }
  readonly host?: BenchmarkHost
  readonly effort?: Readonly<Record<string, number>>
  readonly readme?: string
  readonly summary_csv?: string
  readonly framework_versions?: Readonly<
    Record<string, BenchmarkFrameworkVersion>
  >
}

export interface BenchmarkDataset {
  readonly about?: string
  readonly run?: BenchmarkRun
  readonly frameworks: readonly string[]
  readonly labels?: Readonly<Record<string, string>>
  readonly notes?: readonly string[]
  readonly nsh?: readonly string[]
  readonly metrics: readonly BenchmarkMetric[]
  readonly headroom_tables?: readonly BenchmarkTableSpec[]
  readonly sizes: Readonly<Record<string, BenchmarkSize>>
}

export interface RankedRow {
  readonly fw: string
  readonly label: string
  readonly value: number | null
  readonly role: BenchmarkRole
  readonly color?: string
  readonly culled: boolean
  readonly noisy: boolean
}

export interface RankResult {
  readonly rank: number
  readonly of: number
  readonly value: number
}

export interface BarLayoutRow extends RankedRow {
  readonly width: number
  readonly formatted: string
}

export function normalize_list(
  value: string | readonly string[] | undefined,
): readonly string[] {
  if (!value) return []
  if (typeof value === 'string') return value ? [value] : []
  return value.filter((item): item is string => Boolean(item))
}

export function framework_label(
  data: BenchmarkDataset,
  fw: string,
): string {
  return data.labels?.[fw] ?? fw
}

export function default_size_key(
  data: BenchmarkDataset,
  preferred?: string,
): string {
  if (preferred && data.sizes[preferred]) return preferred
  const keys = Object.keys(data.sizes)
  const app_keys = keys.filter((k) => data.sizes[k]?.scenario !== 'list')

  return app_keys.at(-1) ?? keys.at(-1) ?? ''
}

export function resolve_compare_list(
  data: BenchmarkDataset,
  compare?: string | readonly string[],
): readonly string[] {
  const explicit = normalize_list(compare)

  if (explicit.length > 0) return explicit
  return data.nsh ?? []
}

export function framework_role(
  fw: string,
  highlight: readonly string[],
  compare: readonly string[],
): BenchmarkRole {
  if (highlight.includes(fw)) return 'primary'
  const index = compare.indexOf(fw)

  if (index === 0) return 'secondary'
  if (index > 0) return 'tertiary'
  return 'default'
}

function format_number(value: number): string {
  const abs = Math.abs(value)

  if (abs >= 100) return Math.round(value).toLocaleString('en-US')
  if (abs >= 10) return value.toFixed(1).replace(/\.0$/, '')
  if (abs >= 1) return value.toFixed(2).replace(/\.?0+$/, '')
  if (value === 0) return '0'
  return value.toPrecision(2)
}

export function format_value(
  value: number | null | undefined,
  unit = '',
): string {
  if (typeof value !== 'number' || Number.isNaN(value)) {
    return '—'
  }
  const num = format_number(value)

  return unit ? `${num} ${unit}` : num
}

function compare_ranked(a: RankedRow, b: RankedRow, dir: number): number {
  if (a.value === null && b.value === null) return 0
  if (a.value === null) return 1
  if (b.value === null) return -1
  return dir * (a.value - b.value)
}

function to_ranked_row(
  data: BenchmarkDataset,
  fw: string,
  value: number | null,
  flags: {
    highlight: readonly string[]
    compare: readonly string[]
    colors?: BenchmarkColorMap
    culled: ReadonlySet<string>
    noisy: ReadonlySet<string>
  },
): RankedRow {
  return {
    fw,
    label: framework_label(data, fw),
    value,
    role: framework_role(fw, flags.highlight, flags.compare),
    color: resolve_series_color(fw, flags.colors),
    culled: flags.culled.has(fw),
    noisy: flags.noisy.has(fw),
  }
}

function make_flags(
  size: BenchmarkSize,
  metric_id: string,
  highlight: readonly string[],
  compare: readonly string[],
  colors?: BenchmarkColorMap,
) {
  return {
    highlight,
    compare,
    colors,
    culled: new Set(size.culling ?? []),
    noisy: new Set(size.noisy?.[metric_id] ?? []),
  }
}

export function sort_metric_rows(
  data: BenchmarkDataset,
  size_key: string,
  metric: BenchmarkMetric,
  highlight: readonly string[],
  compare: readonly string[],
  colors?: BenchmarkColorMap,
): RankedRow[] {
  const size = data.sizes[size_key]

  if (!size) return []
  const values = size.values[metric.id] ?? []
  const flags = make_flags(size, metric.id, highlight, compare, colors)
  const dir = metric.better === 'lower' ? 1 : -1

  return data.frameworks
    .map((fw, index) =>
      to_ranked_row(data, fw, values[index] ?? null, flags),
    )
    .toSorted((a, b) => compare_ranked(a, b, dir))
}

export function rank_of(
  data: BenchmarkDataset,
  size_key: string,
  metric: BenchmarkMetric,
  fw: string,
  excluded: ReadonlySet<string> = new Set(),
): RankResult | undefined {
  const rows = sort_metric_rows(data, size_key, metric, [], []).filter(
    (row) => row.value !== null && !excluded.has(row.fw),
  )
  const target = rows.find((row) => row.fw === fw)

  if (!target || target.value === null) return undefined
  const better = rows.filter((row) => {
    if (row.value === null) return false
    return metric.better === 'lower'
      ? row.value < target.value!
      : row.value > target.value!
  }).length

  return { rank: better + 1, of: rows.length, value: target.value }
}

export interface VerdictSegment {
  readonly text: string
  readonly kind: 'plain' | 'fw' | 'stat' | 'size'
  readonly color?: string
}

function fw_segment(
  data: BenchmarkDataset,
  fw: string,
  colors?: BenchmarkColorMap,
): VerdictSegment {
  return {
    text: framework_label(data, fw),
    kind: 'fw',
    color: resolve_series_color(fw, colors),
  }
}

function format_clause_parts(
  fw_seg: VerdictSegment,
  first: number,
  total: number,
  top3: number,
  is_first: boolean,
): VerdictSegment[] {
  const lead = is_first ? ' ranks ' : ' in '
  const stat = is_first ? `#1 in ${first}/${total}` : `${first}/${total}`
  const tail = is_first
    ? ` metrics (top 3 in ${top3})`
    : ` (top 3 in ${top3})`

  return [
    fw_seg,
    { text: lead, kind: 'plain' },
    { text: stat, kind: 'stat' },
    { text: tail, kind: 'plain' },
  ]
}

function rank_clause_segments(
  data: BenchmarkDataset,
  size_key: string,
  fw: string,
  culled: ReadonlySet<string>,
  is_first: boolean,
  colors?: BenchmarkColorMap,
): VerdictSegment[] {
  const ranked = data.metrics
    .map((metric) => rank_of(data, size_key, metric, fw, culled))
    .filter((entry): entry is RankResult => entry !== undefined)

  if (ranked.length === 0) return []
  const first = ranked.filter((entry) => entry.rank === 1).length
  const top3 = ranked.filter((entry) => entry.rank <= 3).length

  return format_clause_parts(
    fw_segment(data, fw, colors),
    first,
    ranked.length,
    top3,
    is_first,
  )
}

function join_segments(
  parts: readonly VerdictSegment[][],
  sep: string,
): VerdictSegment[] {
  return parts.flatMap((part, idx) =>
    idx > 0 ? [{ text: sep, kind: 'plain' as const }, ...part] : part,
  )
}

function build_rank_segments(
  data: BenchmarkDataset,
  size_key: string,
  highlight: readonly string[],
  culled: ReadonlySet<string>,
  colors?: BenchmarkColorMap,
): VerdictSegment[] {
  const ranked_fws = highlight.filter(
    (fw) => data.frameworks.includes(fw) && !culled.has(fw),
  )
  const parts = ranked_fws
    .map((fw, idx) =>
      rank_clause_segments(data, size_key, fw, culled, idx === 0, colors),
    )
    .filter((part) => part.length > 0)

  if (parts.length === 0) return []
  const short = data.sizes[size_key]?.short ?? size_key
  const scope = culled.size > 0 ? ' (full-tree frameworks)' : ''

  return [
    { text: 'At ', kind: 'plain' },
    { text: short, kind: 'size' },
    { text: `${scope}: `, kind: 'plain' },
    ...join_segments(parts, ', '),
    { text: '.', kind: 'plain' },
  ]
}

function culling_verdict_segments(
  data: BenchmarkDataset,
  culled: ReadonlySet<string>,
  colors?: BenchmarkColorMap,
): VerdictSegment[] {
  const fws = [...culled].filter((fw) => data.frameworks.includes(fw))

  if (fws.length === 0) return []
  const plural = fws.length > 1
  const names = join_segments(
    fws.map((fw) => [fw_segment(data, fw, colors)]),
    ' and ',
  )

  return [
    ...names,
    {
      text: ` ${plural ? 'build' : 'builds'} only visible rows here (default content culling), so ${plural ? 'they are' : 'it is'} excluded from full-tree rankings.`,
      kind: 'plain',
    },
  ]
}

function compare_verdict_segments(
  data: BenchmarkDataset,
  size_key: string,
  highlight: readonly string[],
  compare: readonly string[],
  colors?: BenchmarkColorMap,
): VerdictSegment[] {
  const fw = compare.find(
    (item) => data.frameworks.includes(item) && !highlight.includes(item),
  )

  if (!fw) return []
  const ranked = data.metrics
    .map((metric) => rank_of(data, size_key, metric, fw))
    .filter((entry): entry is RankResult => entry !== undefined)

  if (ranked.length === 0) return []
  const first = ranked.filter((entry) => entry.rank === 1).length

  return [
    fw_segment(data, fw, colors),
    { text: ' ranks ', kind: 'plain' },
    { text: `#1 in ${first} of ${ranked.length}`, kind: 'stat' },
    { text: ' measured metrics.', kind: 'plain' },
  ]
}

export function build_verdict_segments(
  data: BenchmarkDataset,
  size_key: string,
  highlight: readonly string[],
  compare: readonly string[],
  colors?: BenchmarkColorMap,
): VerdictSegment[][] {
  const size = data.sizes[size_key]

  if (!size) return []
  const culled = new Set(size.culling ?? [])
  const primary = build_rank_segments(
    data,
    size_key,
    highlight,
    culled,
    colors,
  )
  const extra =
    culled.size > 0
      ? culling_verdict_segments(data, culled, colors)
      : compare_verdict_segments(data, size_key, highlight, compare, colors)

  return [primary, extra].filter((line) => line.length > 0)
}

export function compute_verdict(
  data: BenchmarkDataset,
  size_key: string,
  highlight: readonly string[],
  compare: readonly string[],
  colors?: BenchmarkColorMap,
): string[] {
  return build_verdict_segments(
    data,
    size_key,
    highlight,
    compare,
    colors,
  ).map((segments) => segments.map((segment) => segment.text).join(''))
}

function log_bar_width(
  value: number,
  max: number,
  lo: number,
  plot_w: number,
): number {
  const t =
    (Math.log10(Math.max(value, lo)) - Math.log10(lo)) /
    (Math.log10(max) - Math.log10(lo))

  return Math.max(3, Math.min(plot_w, t * plot_w))
}

function linear_bar_width(
  value: number,
  max: number,
  plot_w: number,
): number {
  if (max <= 0) return 0
  return Math.max(value > 0 ? 3 : 0, (value / max) * plot_w)
}

export function bar_width(
  value: number,
  max: number,
  lo: number,
  scale: BenchmarkScale,
  plot_w: number,
): number {
  if (plot_w <= 0) return 0
  const use_log = scale === 'log' && lo > 0 && max > lo

  return use_log
    ? log_bar_width(value, max, lo, plot_w)
    : linear_bar_width(value, max, plot_w)
}

export function build_bar_rows(
  data: BenchmarkDataset,
  size_key: string,
  metric: BenchmarkMetric,
  highlight: readonly string[],
  compare: readonly string[],
  scale: BenchmarkScale,
  plot_w: number,
  colors?: BenchmarkColorMap,
): { readonly rows: BarLayoutRow[]; readonly log: boolean } {
  const sorted = sort_metric_rows(
    data,
    size_key,
    metric,
    highlight,
    compare,
    colors,
  )
  const present = sorted
    .map((row) => row.value)
    .filter((value): value is number => value !== null)
  const max = present.length > 0 ? Math.max(...present) : 0
  const positive = present.filter((value) => value > 0)
  const log = scale === 'log' && positive.length > 1
  const lo = log ? Math.min(...positive) / 2 : 0

  return {
    log,
    rows: sorted.map((row) => ({
      ...row,
      width:
        row.value === null
          ? 0
          : bar_width(row.value, max, lo, log ? 'log' : 'linear', plot_w),
      formatted: format_value(row.value),
    })),
  }
}

export function metric_extremes(
  values: readonly (number | null)[],
  better: BenchmarkDirection,
): readonly [number | null, number | null] {
  const present = values.filter((value): value is number => value !== null)

  if (present.length === 0) return [null, null]
  const lo = Math.min(...present)
  const hi = Math.max(...present)

  return better === 'lower' ? [lo, hi] : [hi, lo]
}

export function group_order(
  metrics: readonly BenchmarkMetric[],
): readonly string[] {
  return [...new Set(metrics.map((metric) => metric.group))]
}

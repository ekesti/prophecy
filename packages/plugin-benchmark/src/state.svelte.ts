import { getContext, setContext } from 'svelte'
import { SvelteMap } from 'svelte/reactivity'

import {
  default_size_key,
  type BenchmarkDataset,
  type BenchmarkScale,
} from './model'

const KEY = Symbol.for('prophecy:benchmarks')

/**
 * Well-known Svelte context key where Prophecy core exposes generic plugin
 * `pageData` (keyed by each plugin's `dataKey`, e.g. `benchmarks`).
 */
export const PROPHECY_PAGE_DATA_KEY = Symbol.for('prophecy:page-data')

interface _BrowserHost {
  readonly location?: { readonly search: string }
  readonly history?: {
    replaceState(data: unknown, unused: string, url: string): void
  }
}

export type BenchmarkDatasetMap = Readonly<Record<string, BenchmarkDataset>>

export interface BenchmarkPageData {
  readonly benchmarks?: BenchmarkDatasetMap
  readonly [key: string]: unknown
}

export type BenchmarkDirectData =
  | BenchmarkDataset
  | BenchmarkDatasetMap
  | BenchmarkPageData

export interface BenchmarkViewState {
  readonly size: string
  readonly scale: BenchmarkScale
}

export interface BenchmarkContextInput {
  readonly datasets?: BenchmarkDatasetMap
  readonly pageData?: BenchmarkPageData
}

export interface BenchmarkStore {
  getDataset(source: string): BenchmarkDataset | undefined
  getState(
    source: string,
    defaultSize?: string,
    defaultScale?: BenchmarkScale,
  ): BenchmarkViewState
  setSize(source: string, size: string, defaultScale?: BenchmarkScale): void
  setScale(
    source: string,
    scale: BenchmarkScale,
    defaultSize?: string,
  ): void
}

const PAGE_STORES = new WeakMap<object, BenchmarkStore>()

function browser_host(): _BrowserHost {
  return globalThis as unknown as _BrowserHost
}

function is_record(value: unknown): value is Record<string, unknown> {
  return typeof value === 'object' && value !== null
}

export function is_benchmark_dataset(
  value: unknown,
): value is BenchmarkDataset {
  return (
    is_record(value) &&
    Array.isArray(value.frameworks) &&
    is_record(value.sizes)
  )
}

export function datasets_from_page_data(
  page_data: unknown,
): BenchmarkDatasetMap | undefined {
  if (!is_record(page_data)) return undefined
  const raw = page_data.benchmarks

  return is_record(raw) ? (raw as BenchmarkDatasetMap) : undefined
}

function lookup_in_map(
  value: unknown,
  source: string,
): BenchmarkDataset | undefined {
  if (!is_record(value)) return undefined
  const entry = value[source]

  return is_benchmark_dataset(entry) ? entry : undefined
}

function dataset_from_direct(
  source: string,
  direct: unknown,
): BenchmarkDataset | undefined {
  if (is_benchmark_dataset(direct)) return direct
  const from_page = lookup_in_map(datasets_from_page_data(direct), source)

  return from_page ?? lookup_in_map(direct, source)
}

export function resolve_benchmark_dataset(
  source: string,
  direct?: BenchmarkDirectData,
  store?: BenchmarkStore,
): BenchmarkDataset | undefined {
  return dataset_from_direct(source, direct) ?? store?.getDataset(source)
}

function parse_scale(raw: string | null): BenchmarkScale | undefined {
  if (raw === 'log') return 'log'
  return raw === 'linear' ? 'linear' : undefined
}

function read_url_params(): { size?: string; scale?: BenchmarkScale } {
  const search = browser_host().location?.search

  if (!search) return {}
  const params = new URLSearchParams(search)

  return {
    size: params.get('size') ?? undefined,
    scale: parse_scale(params.get('scale')),
  }
}

function write_url_params(size: string, scale: BenchmarkScale): void {
  const host = browser_host()

  if (!host.location || !host.history) return
  const params = new URLSearchParams(host.location.search)

  params.set('size', size)
  params.set('scale', scale)
  host.history.replaceState(null, '', `?${params.toString()}`)
}

function pick_size(
  data: BenchmarkDataset | undefined,
  urlSize: string | undefined,
  defaultSize: string | undefined,
): string {
  if (!data) return defaultSize ?? ''
  if (urlSize && data.sizes[urlSize]) return urlSize
  return default_size_key(data, defaultSize)
}

function resolve_input_datasets(
  input: BenchmarkContextInput,
): BenchmarkDatasetMap {
  return input.datasets ?? datasets_from_page_data(input.pageData) ?? {}
}

export function create_benchmark_store(
  input: BenchmarkContextInput,
): BenchmarkStore {
  const states = new SvelteMap<string, BenchmarkViewState>()

  const read_state = (
    source: string,
    defaultSize?: string,
    defaultScale: BenchmarkScale = 'linear',
  ): BenchmarkViewState => {
    const existing = states.get(source)

    if (existing) return existing
    const url = read_url_params()
    const dataset = resolve_input_datasets(input)[source]

    return {
      size: pick_size(dataset, url.size, defaultSize),
      scale: url.scale ?? defaultScale,
    }
  }

  return {
    getDataset: (source) => resolve_input_datasets(input)[source],
    getState: (source, defaultSize, defaultScale) =>
      read_state(source, defaultSize, defaultScale),
    setSize(source, size, defaultScale) {
      const current = read_state(source, size, defaultScale)

      states.set(source, { size, scale: current.scale })
      write_url_params(size, current.scale)
    },
    setScale(source, scale, defaultSize) {
      const current = read_state(source, defaultSize, scale)

      states.set(source, { size: current.size, scale })
      write_url_params(current.size, scale)
    },
  }
}

function unwrap_page_data(raw: unknown): BenchmarkPageData | undefined {
  const value = typeof raw === 'function' ? (raw as () => unknown)() : raw

  return is_record(value) ? (value as BenchmarkPageData) : undefined
}

function store_for_page_data(raw: object): BenchmarkStore {
  const cached = PAGE_STORES.get(raw)

  if (cached) return cached
  const store = create_benchmark_store({
    get pageData() {
      return unwrap_page_data(raw)
    },
  })

  PAGE_STORES.set(raw, store)
  return store
}

export function set_benchmark_context(
  input: BenchmarkContextInput,
): BenchmarkStore {
  const store = create_benchmark_store(input)

  setContext(KEY, store)
  return store
}

export function get_benchmark_context(): BenchmarkStore | undefined {
  const direct = getContext<BenchmarkStore | undefined>(KEY)

  if (direct) return direct
  const page_data = getContext<unknown>(PROPHECY_PAGE_DATA_KEY)

  if (is_record(page_data) || typeof page_data === 'function') {
    return store_for_page_data(page_data)
  }
  return undefined
}

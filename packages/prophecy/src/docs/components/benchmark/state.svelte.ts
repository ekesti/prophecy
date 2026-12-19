import { getContext, setContext } from 'svelte'
import { SvelteMap } from 'svelte/reactivity'

import {
  default_size_key,
  type BenchmarkDataset,
  type BenchmarkScale,
} from './model.ts'

const KEY = Symbol('prophecy-benchmarks')

interface BrowserHost {
  readonly location?: { readonly search: string }
  readonly history?: {
    replaceState(data: unknown, unused: string, url: string): void
  }
}

export interface BenchmarkViewState {
  readonly size: string
  readonly scale: BenchmarkScale
}

export interface BenchmarkContextInput {
  readonly datasets: Readonly<Record<string, BenchmarkDataset>>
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

function browser_host(): BrowserHost {
  return globalThis as unknown as BrowserHost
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

export function set_benchmark_context(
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

    return {
      size: pick_size(input.datasets[source], url.size, defaultSize),
      scale: url.scale ?? defaultScale,
    }
  }

  const store: BenchmarkStore = {
    getDataset: (source) => input.datasets[source],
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

  setContext(KEY, store)
  return store
}

export function get_benchmark_context(): BenchmarkStore | undefined {
  return getContext<BenchmarkStore | undefined>(KEY)
}

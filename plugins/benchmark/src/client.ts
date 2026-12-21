import type { Plugin } from '@ekesti/prophecy'

import BenchmarkMeta from './benchmark-meta.svelte'
import BenchmarkTable from './benchmark-table.svelte'
import Benchmark from './benchmark.svelte'
import type {
  BenchmarkColorMap,
  BenchmarkDataset,
  BenchmarkScale,
} from './model'
import { set_benchmark_context } from './state.svelte'

/**
 * Browser-safe Prophecy client plugin registering `::benchmark`,
 * `::benchmark-table`, and `::benchmark-meta` with zero Node.js imports.
 */
export const client = {
  name: '@ppcp/benchmark',
  dataKey: 'benchmarks',
  components: { Benchmark, BenchmarkTable, BenchmarkMeta },
} as const satisfies Plugin

export default client

export {
  Benchmark,
  BenchmarkMeta,
  BenchmarkTable,
  set_benchmark_context as setBenchmarkContext,
}

export type { BenchmarkColorMap, BenchmarkDataset, BenchmarkScale }

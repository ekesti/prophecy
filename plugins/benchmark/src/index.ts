import { plugin } from '@ekesti/prophecy'

import {
  Benchmark,
  BenchmarkMeta,
  BenchmarkTable,
  type BenchmarkColorMap,
  type BenchmarkDataset,
  type BenchmarkScale,
} from './client'
import { loadPageBenchmarks } from './server'

/**
 * Prophecy plugin registering `::benchmark`, `::benchmark-table`, and
 * `::benchmark-meta` with split `@ppcp/benchmark/client` and
 * `@ppcp/benchmark/server` entrypoints.
 */
export const benchmark = plugin({
  name: '@ppcp/benchmark',
  client: '@ppcp/benchmark/client',
  server: '@ppcp/benchmark/server',
  dataKey: 'benchmarks',
  components: { Benchmark, BenchmarkTable, BenchmarkMeta },
  loadPageData: ({ root, document }) => loadPageBenchmarks(root, document),
})

export default benchmark

export { Benchmark, BenchmarkMeta, BenchmarkTable, loadPageBenchmarks }

export type { BenchmarkColorMap, BenchmarkDataset, BenchmarkScale }

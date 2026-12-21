import { plugin } from '@ekesti/prophecy'

import { loadPageBenchmarks } from './data'
import type { BenchmarkDataset } from './model'

/**
 * Server-only Prophecy plugin entry providing the JSON benchmark dataset
 * loader for `::benchmark`, `::benchmark-table`, and `::benchmark-meta`.
 */
export const server = plugin({
  name: '@ppcp/benchmark',
  dataKey: 'benchmarks',
  loadPageData: ({ root, document }) => loadPageBenchmarks(root, document),
})

export default server

export { loadPageBenchmarks }

export type { BenchmarkDataset }

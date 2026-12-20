import type { MarkdownDocument } from 'comark'

import { loadPageBenchmarks, resolveBenchmarkPath } from './data.ts'
import type { BenchmarkDataset } from './model.ts'

export interface BenchmarkPageDataContext {
  readonly root: string
  readonly document: MarkdownDocument
}

export interface BenchmarkServerPlugin {
  readonly name: '@ekesti/prophecy-benchmark'
  readonly dataKey: 'benchmarks'
  readonly loadPageData: (
    context: BenchmarkPageDataContext,
  ) => Promise<Record<string, BenchmarkDataset>>
}

/**
 * Server-only Prophecy 0.2 plugin entry providing the JSON benchmark
 * dataset loader for `::benchmark`, `::benchmark-table`, and
 * `::benchmark-meta`.
 */
export const benchmarkServerPlugin: BenchmarkServerPlugin = {
  name: '@ekesti/prophecy-benchmark',
  dataKey: 'benchmarks',
  loadPageData: async ({ root, document }) =>
    loadPageBenchmarks(root, document),
} as const

export default benchmarkServerPlugin

export { loadPageBenchmarks, resolveBenchmarkPath }

export type { BenchmarkDataset }

import {
  Benchmark,
  benchmarkClientPlugin,
  BenchmarkMeta,
  BenchmarkTable,
  createBenchmarkStore,
  getBenchmarkContext,
  PROPHECY_PAGE_DATA_KEY,
  setBenchmarkContext,
  type BarLayoutRow,
  type BenchmarkClientPlugin,
  type BenchmarkColorMap,
  type BenchmarkContextInput,
  type BenchmarkDataset,
  type BenchmarkDatasetMap,
  type BenchmarkDirectData,
  type BenchmarkDirection,
  type BenchmarkFrameworkVersion,
  type BenchmarkHost,
  type BenchmarkMetric,
  type BenchmarkPageData,
  type BenchmarkRole,
  type BenchmarkRun,
  type BenchmarkScale,
  type BenchmarkSize,
  type BenchmarkStore,
  type BenchmarkTableSpec,
  type BenchmarkViewState,
  type RankedRow,
  type RankResult,
  type VerdictSegment,
} from './client'
import {
  benchmarkServerPlugin,
  loadPageBenchmarks,
  resolveBenchmarkPath,
  type BenchmarkPageDataContext,
  type BenchmarkServerPlugin,
} from './server'

export interface BenchmarkPlugin {
  readonly name: '@ppcp/benchmark'
  readonly client: '@ppcp/benchmark/client'
  readonly server: '@ppcp/benchmark/server'
  readonly dataKey: 'benchmarks'
  readonly components: BenchmarkClientPlugin['components']
  readonly loadPageData: BenchmarkServerPlugin['loadPageData']
}

/**
 * Prophecy 0.2 plugin registering `::benchmark`, `::benchmark-table`, and
 * `::benchmark-meta` along with split `@ppcp/benchmark/client` and
 * `@ppcp/benchmark/server` entrypoints.
 */
export const benchmarkPlugin: BenchmarkPlugin = {
  name: '@ppcp/benchmark',
  client: '@ppcp/benchmark/client',
  server: '@ppcp/benchmark/server',
  dataKey: 'benchmarks',
  components: { Benchmark, BenchmarkTable, BenchmarkMeta },
  loadPageData: async ({ root, document }) =>
    loadPageBenchmarks(root, document),
} as const

export default benchmarkPlugin

export {
  Benchmark,
  benchmarkClientPlugin,
  BenchmarkMeta,
  benchmarkServerPlugin,
  BenchmarkTable,
  createBenchmarkStore,
  getBenchmarkContext,
  loadPageBenchmarks,
  PROPHECY_PAGE_DATA_KEY,
  resolveBenchmarkPath,
  setBenchmarkContext,
}

export type {
  BarLayoutRow,
  BenchmarkClientPlugin,
  BenchmarkColorMap,
  BenchmarkContextInput,
  BenchmarkDataset,
  BenchmarkDatasetMap,
  BenchmarkDirectData,
  BenchmarkDirection,
  BenchmarkFrameworkVersion,
  BenchmarkHost,
  BenchmarkMetric,
  BenchmarkPageData,
  BenchmarkPageDataContext,
  BenchmarkRole,
  BenchmarkRun,
  BenchmarkScale,
  BenchmarkServerPlugin,
  BenchmarkSize,
  BenchmarkStore,
  BenchmarkTableSpec,
  BenchmarkViewState,
  RankedRow,
  RankResult,
  VerdictSegment,
}

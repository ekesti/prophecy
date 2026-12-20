import BenchmarkMeta from './benchmark-meta.svelte'
import BenchmarkTable from './benchmark-table.svelte'
import Benchmark from './benchmark.svelte'
import type {
  BarLayoutRow,
  BenchmarkColorMap,
  BenchmarkDataset,
  BenchmarkDirection,
  BenchmarkFrameworkVersion,
  BenchmarkHost,
  BenchmarkMetric,
  BenchmarkRole,
  BenchmarkRun,
  BenchmarkScale,
  BenchmarkSize,
  BenchmarkTableSpec,
  RankedRow,
  RankResult,
  VerdictSegment,
} from './model.ts'
import {
  create_benchmark_store,
  get_benchmark_context,
  PROPHECY_PAGE_DATA_KEY,
  set_benchmark_context,
  type BenchmarkContextInput,
  type BenchmarkDatasetMap,
  type BenchmarkDirectData,
  type BenchmarkPageData,
  type BenchmarkStore,
  type BenchmarkViewState,
} from './state.svelte.ts'

export interface BenchmarkClientPlugin {
  readonly name: '@ekesti/prophecy-benchmark'
  readonly dataKey: 'benchmarks'
  readonly components: {
    readonly Benchmark: typeof Benchmark
    readonly BenchmarkTable: typeof BenchmarkTable
    readonly BenchmarkMeta: typeof BenchmarkMeta
  }
}

/**
 * Browser-safe Prophecy 0.2 client plugin registering `::benchmark`,
 * `::benchmark-table`, and `::benchmark-meta` with zero Node.js imports.
 */
export const benchmarkClientPlugin: BenchmarkClientPlugin = {
  name: '@ekesti/prophecy-benchmark',
  dataKey: 'benchmarks',
  components: { Benchmark, BenchmarkTable, BenchmarkMeta },
} as const

export default benchmarkClientPlugin

export {
  Benchmark,
  BenchmarkMeta,
  BenchmarkTable,
  create_benchmark_store as createBenchmarkStore,
  get_benchmark_context as getBenchmarkContext,
  PROPHECY_PAGE_DATA_KEY,
  set_benchmark_context as setBenchmarkContext,
}

export type {
  BarLayoutRow,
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
  BenchmarkRole,
  BenchmarkRun,
  BenchmarkScale,
  BenchmarkSize,
  BenchmarkStore,
  BenchmarkTableSpec,
  BenchmarkViewState,
  RankedRow,
  RankResult,
  VerdictSegment,
}

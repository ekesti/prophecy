import { describe, expect, it, mock } from 'bun:test'
import { existsSync, readFileSync } from 'node:fs'
import { mkdtemp, mkdir, readFile, rm, writeFile } from 'node:fs/promises'
import { tmpdir } from 'node:os'
import { join } from 'node:path'

import type { MarkdownDocument } from 'comark'

import { loadPageBenchmarks, resolveBenchmarkPath } from '#src/data'
import {
  build_bar_rows,
  compute_verdict,
  default_size_key,
  format_value,
  metric_extremes,
  rank_of,
  resolve_series_color,
  type BenchmarkDataset,
} from '#src/model'
import serverDefault, { benchmarkServerPlugin } from '#src/server'
import {
  create_benchmark_store,
  datasets_from_page_data,
  resolve_benchmark_dataset,
} from '#src/state.svelte'

const SAMPLE: BenchmarkDataset = {
  frameworks: ['etch', 'nsh', 'other'],
  labels: { other: 'egui' },
  nsh: ['nsh'],
  metrics: [
    {
      id: 'startup',
      label: 'Startup',
      unit: 'ms',
      better: 'lower',
      group: 'Baseline',
    },
    {
      id: 'scroll_fps',
      label: 'Scroll FPS',
      unit: 'fps',
      better: 'higher',
      group: 'Smoothness',
    },
  ],
  sizes: {
    '300': {
      rows: 300,
      scenario: 'app',
      label: '300 rows',
      short: '300 rows',
      culling: ['nsh'],
      values: {
        startup: [200, 100, 500],
        scroll_fps: [144, 144, null],
      },
    },
    'list-10000': {
      rows: 10000,
      scenario: 'list',
      label: 'list 10,000 rows',
      short: 'list 10,000',
      values: {
        startup: [50, 80, 120],
        scroll_fps: [144, 144, 144],
      },
    },
  },
}

describe('benchmark model', () => {
  it('formats tabular numbers across magnitudes', () => {
    expect(format_value(null)).toBe('—')
    expect(format_value(0)).toBe('0')
    expect(format_value(0.274)).toBe('0.27')
    expect(format_value(7.19)).toBe('7.19')
    expect(format_value(12.0)).toBe('12')
    expect(format_value(1234.6, 'ms')).toBe('1,235 ms')
  })

  it('picks largest non-list size by default', () => {
    expect(default_size_key(SAMPLE)).toBe('300')
    expect(default_size_key(SAMPLE, 'list-10000')).toBe('list-10000')
  })

  it('ranks ties fairly and excludes culled frameworks from verdict scope', () => {
    const fps = SAMPLE.metrics[1]!

    expect(rank_of(SAMPLE, '300', fps, 'etch')).toEqual({
      rank: 1,
      of: 2,
      value: 144,
    })

    const verdict = compute_verdict(
      SAMPLE,
      '300',
      ['etch', 'nsh', 'other'],
      ['nsh'],
    )

    expect(verdict[0]).toContain(
      'At 300 rows (full-tree frameworks): etch ranks #1 in 2/2 metrics (top 3 in 2), egui in 0/1 (top 3 in 1).',
    )
    expect(verdict[1]).toContain('nsh builds only visible rows')
  })

  it('computes linear bar rows with nulls last', () => {
    const built = build_bar_rows(
      SAMPLE,
      '300',
      SAMPLE.metrics[1]!,
      ['etch'],
      ['nsh'],
      'linear',
      200,
    )

    expect(built.log).toBe(false)
    expect(built.rows.at(-1)?.fw).toBe('other')
    expect(built.rows.at(-1)?.value).toBeNull()
    expect(built.rows[0]?.width).toBe(200)
  })

  it('computes log bar rows scaled to max width', () => {
    const logBuilt = build_bar_rows(
      SAMPLE,
      '300',
      SAMPLE.metrics[0]!,
      ['etch'],
      ['nsh'],
      'log',
      200,
    )

    expect(logBuilt.log).toBe(true)
    expect(logBuilt.rows[0]?.fw).toBe('nsh')
    expect(logBuilt.rows[2]?.width).toBe(200)
  })

  it('resolves named series colors to theme tokens', () => {
    const colors = {
      etch: 'orange',
      mygo: 'blue',
      nsh: 'green',
      egui: 'purple',
      unknown: 'neon',
    }

    expect(resolve_series_color('etch', colors)).toBe('var(--p-accent)')
    expect(resolve_series_color('mygo', colors)).toBe('var(--p-tone-note)')
    expect(resolve_series_color('nsh', colors)).toBe('var(--p-tone-tip)')
    expect(resolve_series_color('egui', colors)).toBe(
      'var(--p-tone-important)',
    )
    expect(resolve_series_color('unknown', colors)).toBeUndefined()
    expect(resolve_series_color('zgui', colors)).toBeUndefined()
  })

  it('resolves metric best/worst extremes by direction', () => {
    expect(metric_extremes([200, 100, null, 500], 'lower')).toEqual([
      100, 500,
    ])
    expect(metric_extremes([10, 144, null, 60], 'higher')).toEqual([
      144, 10,
    ])
    expect(metric_extremes([null, null], 'lower')).toEqual([null, null])
  })
})

describe('benchmark data loader', () => {
  it('blocks path traversal and non-json paths', () => {
    expect(resolveBenchmarkPath('/site', '../secret.json')).toBeUndefined()
    expect(resolveBenchmarkPath('/site', '/abs.json')).toBeUndefined()
    expect(resolveBenchmarkPath('/site', 'data.toml')).toBeUndefined()
    expect(resolveBenchmarkPath('/site', 'benchmarks/gui-bench.json')).toBe(
      '/site/benchmarks/gui-bench.json',
    )
  })

  it('loads datasets referenced by benchmark Comark nodes', async () => {
    const dir = await mkdtemp(join(tmpdir(), 'prophecy-bm-'))

    try {
      await mkdir(join(dir, 'benchmarks'), { recursive: true })
      await writeFile(
        join(dir, 'benchmarks', 'sample.json'),
        JSON.stringify(SAMPLE),
      )
      const doc: MarkdownDocument = {
        frontmatter: {},
        meta: {},
        nodes: [
          ['benchmark', { source: 'benchmarks/sample.json' }],
          ['benchmark-table', { source: 'benchmarks/sample.json' }],
          ['p', {}, 'prose'],
        ],
      }
      const loaded = await loadPageBenchmarks(dir, doc)

      expect(Object.keys(loaded)).toEqual(['benchmarks/sample.json'])
      expect(loaded['benchmarks/sample.json']?.frameworks).toEqual([
        'etch',
        'nsh',
        'other',
      ])
      expect(serverDefault).toBe(benchmarkServerPlugin)
      expect(benchmarkServerPlugin.name).toBe('@ekesti/prophecy-benchmark')
      expect(benchmarkServerPlugin.dataKey).toBe('benchmarks')
      expect(
        await benchmarkServerPlugin.loadPageData({
          root: dir,
          document: doc,
        }),
      ).toEqual(loaded)
    } finally {
      await rm(dir, { recursive: true, force: true })
    }
  })
})

describe('benchmark state & dataset resolution', () => {
  it('reads datasets from direct dataset, map, pageData, and store', () => {
    const store = create_benchmark_store({
      pageData: { benchmarks: { 'benchmarks/sample.json': SAMPLE } },
    })

    expect(
      datasets_from_page_data({
        benchmarks: { 'benchmarks/sample.json': SAMPLE },
      }),
    ).toEqual({ 'benchmarks/sample.json': SAMPLE })
    expect(
      resolve_benchmark_dataset('benchmarks/sample.json', SAMPLE),
    ).toBe(SAMPLE)
    expect(
      resolve_benchmark_dataset('benchmarks/sample.json', {
        benchmarks: { 'benchmarks/sample.json': SAMPLE },
      }),
    ).toBe(SAMPLE)
    expect(
      resolve_benchmark_dataset('benchmarks/sample.json', {
        'benchmarks/sample.json': SAMPLE,
      }),
    ).toBe(SAMPLE)
    expect(
      resolve_benchmark_dataset('benchmarks/sample.json', undefined, store),
    ).toBe(SAMPLE)
    expect(store.getState('benchmarks/sample.json')).toEqual({
      size: '300',
      scale: 'linear',
    })
  })
})

describe('benchmarkPlugin export', () => {
  it('exposes Prophecy 0.2 plugin metadata, components, and loadPageData', async () => {
    const stub = () => ({})

    void mock.module('#src/benchmark.svelte', () => ({ default: stub }))
    void mock.module('#src/benchmark-table.svelte', () => ({
      default: stub,
    }))
    void mock.module('#src/benchmark-meta.svelte', () => ({
      default: stub,
    }))

    const clientMod = await import('#src/client')
    const mod = await import('#src')
    const { benchmarkPlugin } = mod

    expect(clientMod.default).toBe(clientMod.benchmarkClientPlugin)
    expect(clientMod.benchmarkClientPlugin.name).toBe(
      '@ekesti/prophecy-benchmark',
    )
    expect(clientMod.benchmarkClientPlugin.dataKey).toBe('benchmarks')
    expect(
      Object.keys(clientMod.benchmarkClientPlugin.components).sort(),
    ).toEqual(['Benchmark', 'BenchmarkMeta', 'BenchmarkTable'])
    expect(typeof clientMod.getBenchmarkContext).toBe('function')
    expect(typeof clientMod.setBenchmarkContext).toBe('function')
    expect(typeof clientMod.createBenchmarkStore).toBe('function')
    expect(typeof clientMod.PROPHECY_PAGE_DATA_KEY).toBe('symbol')

    expect(mod.default).toBe(benchmarkPlugin)
    expect(benchmarkPlugin.name).toBe('@ekesti/prophecy-benchmark')
    expect(benchmarkPlugin.client).toBe('@ekesti/prophecy-benchmark/client')
    expect(benchmarkPlugin.server).toBe('@ekesti/prophecy-benchmark/server')
    expect(benchmarkPlugin.dataKey).toBe('benchmarks')
    expect(Object.keys(benchmarkPlugin.components).sort()).toEqual([
      'Benchmark',
      'BenchmarkMeta',
      'BenchmarkTable',
    ])

    const dir = await mkdtemp(join(tmpdir(), 'prophecy-bm-plugin-'))

    try {
      await mkdir(join(dir, 'benchmarks'), { recursive: true })
      await writeFile(
        join(dir, 'benchmarks', 'sample.json'),
        JSON.stringify(SAMPLE),
      )
      const document: MarkdownDocument = {
        frontmatter: {},
        meta: {},
        nodes: [['benchmark-meta', { source: 'benchmarks/sample.json' }]],
      }
      const loaded = await benchmarkPlugin.loadPageData({
        root: dir,
        document,
      })

      expect(loaded['benchmarks/sample.json']).toEqual(SAMPLE)
    } finally {
      await rm(dir, { recursive: true, force: true })
    }
  })

  it('uses unnamed container queries and data-wide on Svelte wrappers', async () => {
    const srcDir = join(import.meta.dir, '..', 'src')
    const files = [
      'benchmark.svelte',
      'benchmark-table.svelte',
      'benchmark-meta.svelte',
    ]

    const contents = await Promise.all(
      files.map((file) => readFile(join(srcDir, file), 'utf8')),
    )

    for (const content of contents) {
      expect(content).not.toContain('@container article')
      expect(content).toContain('data-wide=""')
    }
  })

  it('keeps src/client.ts and its transitive module graph 100% browser-pure (zero node:* imports)', () => {
    const srcDir = join(import.meta.dir, '..', 'src')
    const visited = new Set<string>()
    const resolve_local = (rel: string): string =>
      existsSync(join(srcDir, rel)) ? rel : `${rel}.ts`
    const visit = (rel: string): void => {
      const target = resolve_local(rel)

      if (visited.has(target)) return
      visited.add(target)
      const source = readFileSync(join(srcDir, target), 'utf8')

      expect(source).not.toMatch(/['"]node:[^'"]+['"]/)
      for (const match of source.matchAll(/from\s+['"](\.\/[^'"]+)['"]/g)) {
        const next = match[1]?.slice(2)

        if (next) visit(next)
      }
    }

    visit('client.ts')
    expect(visited.has('client.ts')).toBe(true)
    expect(visited.has('data.ts')).toBe(false)
    expect(visited.has('server.ts')).toBe(false)
  })
})

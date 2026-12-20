import { readFile } from 'node:fs/promises'
import { isAbsolute, relative, resolve as resolve_path } from 'node:path'

import type { MarkdownDocument } from 'comark'

import type { BenchmarkDataset } from './model.ts'

const BENCHMARK_TAGS = new Set([
  'benchmark',
  'benchmark-table',
  'benchmark-meta',
])

type _Node = MarkdownDocument['nodes'][number]

function is_element(
  node: _Node | undefined,
): node is [string, Record<string, unknown>, ..._Node[]] {
  return (
    Array.isArray(node) &&
    typeof node[0] === 'string' &&
    typeof node[1] === 'object' &&
    node[1] !== null &&
    !Array.isArray(node[1])
  )
}

function record_source(
  tag: string,
  props: Record<string, unknown>,
  out: Set<string>,
): void {
  if (!BENCHMARK_TAGS.has(tag) || typeof props.source !== 'string') return
  const source = props.source.trim()

  if (source) out.add(source)
}

function collect_sources(nodes: readonly _Node[], out: Set<string>): void {
  for (const node of nodes) {
    if (!is_element(node)) continue
    const [tag, props, ...children] = node

    record_source(tag, props, out)
    collect_sources(children, out)
  }
}

function is_rel_inside(rel: string): boolean {
  return rel.length > 0 && !rel.startsWith('..') && !isAbsolute(rel)
}

export function resolveBenchmarkPath(
  root: string,
  source: string,
): string | undefined {
  if (!source.endsWith('.json') || isAbsolute(source)) return undefined
  const base = resolve_path(root)
  const target = resolve_path(base, source)

  return is_rel_inside(relative(base, target)) ? target : undefined
}

/**
 * Loads JSON benchmark datasets referenced by `::benchmark`,
 * `::benchmark-table`, or `::benchmark-meta` nodes inside a parsed Comark
 * document. Paths must be relative `.json` files inside `root`.
 */
export async function loadPageBenchmarks(
  root: string,
  document: MarkdownDocument,
): Promise<Record<string, BenchmarkDataset>> {
  const sources = new Set<string>()

  collect_sources(document.nodes, sources)
  if (sources.size === 0) return {}

  const entries = await Promise.all(
    [...sources].map(async (source) => {
      const file = resolveBenchmarkPath(root, source)

      if (!file) {
        throw new Error(
          `Invalid benchmark source "${source}": expected a relative .json path inside the site root.`,
        )
      }
      const raw = await readFile(file, 'utf8')
      const data = JSON.parse(raw) as BenchmarkDataset

      return [source, data] as const
    }),
  )

  return Object.fromEntries(entries)
}

export type { BenchmarkDataset }

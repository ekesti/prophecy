import type { Path } from '#src/i18n.ts'

export interface SearchSection {
  readonly id: string
  readonly heading: string
  readonly text: string
}

export interface SearchRecord {
  readonly slug: string
  readonly href: Path
  readonly title: string
  readonly description?: string
  readonly collection?: string
  readonly collectionTitle?: string
  readonly breadcrumbs: readonly string[]
  readonly sections: readonly SearchSection[]
}

export interface SearchRange {
  readonly start: number
  readonly end: number
}

export interface SearchHit {
  readonly record: SearchRecord
  readonly href: string
  readonly title: string
  readonly heading?: string
  readonly breadcrumbs: readonly string[]
  readonly snippet: string
  readonly matches: readonly SearchRange[]
  readonly score: number
}

export interface SearchOptions {
  readonly limit?: number
  readonly collection?: string
}

const DEFAULT_LIMIT = 20
const SNIPPET_LENGTH = 140
const SNIPPET_LEAD = 42
const WORD_BOUNDARY = /[\s/_.-]/

function tokenize_query(query: string): string[] {
  return query
    .trim()
    .toLowerCase()
    .split(/\s+/)
    .filter((term) => term.length > 0)
}

function is_word_start(text: string, index: number): boolean {
  if (index === 0) return true
  const prev = text[index - 1] ?? ''

  return WORD_BOUNDARY.test(prev)
}

function subsequence_span(haystack: string, needle: string): number {
  let hi = 0
  let first = -1

  for (const ch of needle) {
    const found = haystack.indexOf(ch, hi)

    if (found === -1) return -1
    if (first === -1) first = found
    hi = found + 1
  }

  return hi - first
}

function fuzzy_subsequence_score(haystack: string, needle: string): number {
  if (needle.length < 2 || haystack.length < needle.length) return 0
  const span = subsequence_span(haystack, needle)

  return span !== -1 && span <= needle.length * 3 ? 1 : 0
}

function score_substring_or_fuzzy(
  lower: string,
  term: string,
  word: number,
  sub: number,
  fuzzy: number,
): number {
  const index = lower.indexOf(term)

  if (index !== -1) return is_word_start(lower, index) ? word : sub
  return fuzzy_subsequence_score(lower, term) > 0 ? fuzzy : 0
}

function score_short_field(
  text: string,
  term: string,
  weights: readonly [number, number, number, number, number],
): number {
  const lower = text.toLowerCase()
  const [exact, prefix, word, sub, fuzzy] = weights

  if (lower === term) return exact
  if (lower.startsWith(term)) return prefix
  return score_substring_or_fuzzy(lower, term, word, sub, fuzzy)
}

function score_body_field(text: string, term: string): number {
  const lower = text.toLowerCase()
  const index = lower.indexOf(term)

  if (index === -1) return 0
  return is_word_start(lower, index) ? 22 : 14
}

const TITLE_WEIGHTS: readonly [number, number, number, number, number] = [
  120, 90, 75, 55, 25,
]
const HEADING_WEIGHTS: readonly [number, number, number, number, number] = [
  80, 60, 50, 36, 16,
]
const CRUMB_WEIGHTS: readonly [number, number, number, number, number] = [
  44, 40, 32, 24, 10,
]

function best_crumb_score(
  breadcrumbs: readonly string[],
  term: string,
): number {
  return breadcrumbs.reduce(
    (best, crumb) =>
      Math.max(best, score_short_field(crumb, term, CRUMB_WEIGHTS)),
    0,
  )
}

function score_section_term(
  record: SearchRecord,
  section: SearchSection,
  term: string,
): number {
  const title_score = score_short_field(record.title, term, TITLE_WEIGHTS)
  const heading_score = section.heading
    ? score_short_field(section.heading, term, HEADING_WEIGHTS)
    : 0
  const crumb_score = best_crumb_score(record.breadcrumbs, term)
  const body_score = Math.max(
    score_body_field(section.text, term),
    record.description ? score_body_field(record.description, term) : 0,
  )

  return Math.max(title_score, heading_score, crumb_score, body_score)
}

function score_section(
  record: SearchRecord,
  section: SearchSection,
  terms: readonly string[],
): number {
  let total = 0

  for (const term of terms) {
    const term_score = score_section_term(record, section, term)

    if (term_score === 0) return 0
    total += term_score
  }

  return total
}

function first_match_index(text: string, terms: readonly string[]): number {
  const lower = text.toLowerCase()
  let best = -1

  for (const term of terms) {
    const index = lower.indexOf(term)

    if (index !== -1 && (best === -1 || index < best)) best = index
  }
  return best
}

function clip_window(
  text: string,
  focus: number,
): {
  readonly slice: string
  readonly prefix: boolean
  readonly suffix: boolean
} {
  if (text.length <= SNIPPET_LENGTH) {
    return { slice: text, prefix: false, suffix: false }
  }
  const start = focus === -1 ? 0 : Math.max(0, focus - SNIPPET_LEAD)
  const end = Math.min(text.length, start + SNIPPET_LENGTH)

  return {
    slice: text.slice(start, end).trim(),
    prefix: start > 0,
    suffix: end < text.length,
  }
}

function build_snippet(
  text: string,
  terms: readonly string[],
): { readonly snippet: string; readonly matches: readonly SearchRange[] } {
  if (!text) return { snippet: '', matches: [] }
  const focus = first_match_index(text, terms)
  const { slice, prefix, suffix } = clip_window(text, focus)
  const snippet = `${prefix ? '…' : ''}${slice}${suffix ? '…' : ''}`

  return { snippet, matches: find_ranges(snippet, terms) }
}

function collect_term_ranges(
  lower: string,
  term: string,
  out: SearchRange[],
): void {
  let offset = 0

  while (offset < lower.length) {
    const index = lower.indexOf(term, offset)

    if (index === -1) return
    out.push({ start: index, end: index + term.length })
    offset = index + term.length
  }
}

function merge_ranges(ranges: readonly SearchRange[]): SearchRange[] {
  const sorted = [...ranges].toSorted(
    (a, b) => a.start - b.start || b.end - a.end,
  )
  const merged: SearchRange[] = []

  for (const range of sorted) {
    const prev = merged.at(-1)

    if (prev && range.start <= prev.end) {
      merged[merged.length - 1] = {
        start: prev.start,
        end: Math.max(prev.end, range.end),
      }
    } else {
      merged.push(range)
    }
  }

  return merged
}

function find_ranges(
  text: string,
  terms: readonly string[],
): SearchRange[] {
  const lower = text.toLowerCase()
  const raw: SearchRange[] = []

  for (const term of terms) collect_term_ranges(lower, term, raw)
  return merge_ranges(raw)
}

function section_candidates(
  record: SearchRecord,
): readonly SearchSection[] {
  if (record.sections.length > 0) return record.sections
  return [{ id: '', heading: '', text: record.description ?? '' }]
}

function pick_winning_section(
  record: SearchRecord,
  terms: readonly string[],
): { readonly section: SearchSection; readonly score: number } | undefined {
  let winner:
    | { readonly section: SearchSection; readonly score: number }
    | undefined

  for (const section of section_candidates(record)) {
    const score = score_section(record, section, terms)

    if (score > (winner?.score ?? 0)) winner = { section, score }
  }
  return winner
}

function format_hit(
  record: SearchRecord,
  section: SearchSection,
  score: number,
  terms: readonly string[],
): SearchHit {
  const body = section.text || (record.description ?? '')
  const { snippet, matches } = build_snippet(body, terms)
  const href = section.id ? `${record.href}#${section.id}` : record.href

  return {
    record,
    href,
    title: record.title,
    ...(section.heading ? { heading: section.heading } : {}),
    breadcrumbs: record.breadcrumbs,
    snippet,
    matches,
    score,
  }
}

function best_hit_for_record(
  record: SearchRecord,
  terms: readonly string[],
): SearchHit | undefined {
  const winner = pick_winning_section(record, terms)

  return winner
    ? format_hit(record, winner.section, winner.score, terms)
    : undefined
}

function matches_collection(
  record: SearchRecord,
  collection: string | undefined,
): boolean {
  return collection === undefined || record.collection === collection
}

/**
 * Zero-dependency client search matcher supporting prefix, CJK-friendly
 * substring, and fuzzy subsequence scoring (`title > heading > breadcrumb >
 * body`) with deep-linked `#sectionId` hits and snippet match ranges.
 */
export function search_docs(
  records: readonly SearchRecord[],
  query: string,
  options: SearchOptions = {},
): readonly SearchHit[] {
  const terms = tokenize_query(query)

  if (terms.length === 0) return []
  const limit = options.limit ?? DEFAULT_LIMIT

  return records
    .filter((record) => matches_collection(record, options.collection))
    .map((record) => best_hit_for_record(record, terms))
    .filter((hit): hit is SearchHit => hit !== undefined)
    .toSorted((a, b) => b.score - a.score || a.title.localeCompare(b.title))
    .slice(0, limit)
}

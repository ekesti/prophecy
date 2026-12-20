import type { Path } from '#src/i18n.ts'

export interface SearchSection {
  readonly id: string
  readonly heading: string
  readonly text: string
  readonly code?: string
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

export interface SearchIndex {
  readonly version: 2
  readonly records: readonly SearchRecord[]
  readonly postings: Readonly<Record<string, readonly number[]>>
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
  readonly maxHitsPerPage?: number
}

const DEFAULT_LIMIT = 20
const DEFAULT_MAX_HITS_PER_PAGE = 2
const SECONDARY_SCORE_RATIO = 0.5
const SNIPPET_LENGTH = 140
const SNIPPET_LEAD = 42
const MAX_TYPO_EXPANSIONS = 6
const WORD_BOUNDARY = /[\s/_.-]/
const CJK_CHAR_RE =
  /[\p{Script=Han}\p{Script=Hiragana}\p{Script=Katakana}\p{Script=Hangul}]/u
const CJK_RUN_RE =
  /[\p{Script=Han}\p{Script=Hiragana}\p{Script=Katakana}\p{Script=Hangul}]+/gu
const LATIN_TOKEN_RE =
  /--?[a-z0-9][a-z0-9_-]*|[a-z0-9][a-z0-9_.-]*[a-z0-9]|[a-z0-9]{2,}/gi
const CAMEL_SPLIT_RE = /([a-z])([A-Z])/g

function add_cjk_grams(run: string, out: Set<string>): void {
  const chars = Array.from(run)

  for (const ch of chars) out.add(ch)
  for (let i = 0; i < chars.length - 1; i += 1) {
    out.add(`${chars[i]}${chars[i + 1]}`)
  }
}

function add_latin_parts(raw: string, out: Set<string>): void {
  const lower = raw.toLowerCase()

  out.add(lower)
  const split = raw.replace(CAMEL_SPLIT_RE, '$1 $2').toLowerCase()

  for (const part of split.split(/[^a-z0-9]+/)) {
    if (part.length >= 2) out.add(part)
  }
}

function extract_index_tokens(text: string, out: Set<string>): void {
  if (!text) return
  for (const [raw] of text.matchAll(LATIN_TOKEN_RE)) {
    add_latin_parts(raw, out)
  }
  for (const [run] of text.matchAll(CJK_RUN_RE)) {
    add_cjk_grams(run, out)
  }
}

function record_tokens(record: SearchRecord): Set<string> {
  const tokens = new Set<string>()

  extract_index_tokens(record.title, tokens)
  if (record.description) extract_index_tokens(record.description, tokens)
  for (const crumb of record.breadcrumbs) {
    extract_index_tokens(crumb, tokens)
  }
  for (const section of record.sections) {
    extract_index_tokens(section.heading, tokens)
    extract_index_tokens(section.text, tokens)
    if (section.code) extract_index_tokens(section.code, tokens)
  }
  return tokens
}

function append_posting(
  map: Map<string, number[]>,
  token: string,
  doc_id: number,
): void {
  const list = map.get(token)

  if (list) list.push(doc_id)
  else map.set(token, [doc_id])
}

/**
 * Builds a compact v2 inverted index (`SearchIndex`) over `records` for
 * O(1) term posting lookup, prefix/substring expansion, CJK n-gram lookup,
 * and bounded Damerau-Levenshtein typo tolerance.
 */
export function create_search_index(
  records: readonly SearchRecord[],
): SearchIndex {
  const map = new Map<string, number[]>()

  records.forEach((record, doc_id) => {
    for (const token of record_tokens(record)) {
      append_posting(map, token, doc_id)
    }
  })
  const postings: Record<string, readonly number[]> = {}

  for (const [token, docs] of map) postings[token] = docs
  return { version: 2, records, postings }
}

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

function is_transposition(
  a: string,
  b: string,
  i: number,
  j: number,
): boolean {
  return i > 1 && j > 1 && a[i - 1] === b[j - 2] && a[i - 2] === b[j - 1]
}

function dl_base_cost(
  a: string,
  b: string,
  i: number,
  j: number,
  prev1: readonly number[],
  curr: readonly number[],
): number {
  const cost = a[i - 1] === b[j - 1] ? 0 : 1
  const sub = (prev1[j - 1] as number) + cost
  const ins = (curr[j - 1] as number) + 1
  const del = (prev1[j] as number) + 1

  return Math.min(sub, ins, del)
}

function dl_cell(
  a: string,
  b: string,
  i: number,
  j: number,
  prev2: readonly number[],
  prev1: readonly number[],
  curr: readonly number[],
): number {
  const best = dl_base_cost(a, b, i, j, prev1, curr)

  if (is_transposition(a, b, i, j)) {
    return Math.min(best, (prev2[j - 2] as number) + 1)
  }
  return best
}

function fill_dl_row(
  a: string,
  b: string,
  i: number,
  prev2: readonly number[],
  prev1: readonly number[],
): { readonly row: number[]; readonly min: number } {
  const curr = Array.from<number>({ length: b.length + 1 })

  curr[0] = i
  let min = i

  for (let j = 1; j <= b.length; j += 1) {
    const val = dl_cell(a, b, i, j, prev2, prev1, curr)

    curr[j] = val
    if (val < min) min = val
  }
  return { row: curr, min }
}

function run_dl_matrix(a: string, b: string, max_dist: number): number {
  let prev2: number[] = []
  let prev1 = Array.from({ length: b.length + 1 }, (_, j) => j)

  for (let i = 1; i <= a.length; i += 1) {
    const { row, min } = fill_dl_row(a, b, i, prev2, prev1)

    if (min > max_dist) return max_dist + 1
    prev2 = prev1
    prev1 = row
  }

  return prev1[b.length] as number
}

/**
 * Computes bounded optimal-string-alignment Damerau-Levenshtein distance
 * (treating adjacent character transpositions as a single edit). Returns
 * `max_dist + 1` as soon as the edit distance is guaranteed to exceed
 * `max_dist`.
 */
export function damerau_levenshtein(
  a: string,
  b: string,
  max_dist: number,
): number {
  if (a === b) return 0
  if (Math.abs(a.length - b.length) > max_dist) return max_dist + 1
  return run_dl_matrix(a, b, max_dist)
}

function max_typo_distance(term: string): number {
  if (term.length < 3 || CJK_CHAR_RE.test(term)) return 0
  return term.length >= 6 ? 2 : 1
}

interface _TypoMatch {
  readonly token: string
  readonly dist: number
}

interface _TermLookup {
  readonly raw: string
  readonly docs: ReadonlySet<number>
  readonly typos: readonly _TypoMatch[]
}

function add_postings(
  target: Set<number>,
  postings: readonly number[] | undefined,
): void {
  if (!postings) return
  for (const id of postings) target.add(id)
}

function intersect_sets(
  base: ReadonlySet<number>,
  other: ReadonlySet<number>,
): Set<number> {
  const out = new Set<number>()

  for (const id of base) {
    if (other.has(id)) out.add(id)
  }
  return out
}

function extract_cjk_query_grams(term: string): Set<string> {
  const grams = new Set<string>()

  for (const [run] of term.matchAll(CJK_RUN_RE)) {
    const chars = Array.from(run)

    if (chars.length === 1) grams.add(run)
    for (let i = 0; i < chars.length - 1; i += 1) {
      grams.add(`${chars[i]}${chars[i + 1]}`)
    }
  }
  return grams
}

function posting_set(index: SearchIndex, token: string): Set<number> {
  return new Set(index.postings[token] ?? [])
}

function intersect_gram_postings(
  index: SearchIndex,
  grams: ReadonlySet<string>,
): ReadonlySet<number> {
  const [first, ...rest] = grams

  if (!first) return new Set()
  let acc = posting_set(index, first)

  for (const gram of rest) {
    if (acc.size === 0) return acc
    acc = intersect_sets(acc, posting_set(index, gram))
  }
  return acc
}

function lookup_cjk_docs(
  index: SearchIndex,
  term: string,
): ReadonlySet<number> {
  return intersect_gram_postings(index, extract_cjk_query_grams(term))
}

function matches_direct_vocab(vocab: string, term: string): boolean {
  const len = term.length

  if (vocab === term) return true
  if (len >= 2 && vocab.startsWith(term)) return true
  return len >= 3 && vocab.includes(term)
}

function check_typo_vocab(
  vocab: string,
  term: string,
  max_dist: number,
  postings: readonly number[] | undefined,
  docs: Set<number>,
  typos: _TypoMatch[],
): boolean {
  if (max_dist <= 0 || CJK_CHAR_RE.test(vocab)) return false
  const dist = damerau_levenshtein(term, vocab, max_dist)

  if (dist > max_dist) return false
  add_postings(docs, postings)
  typos.push({ token: vocab, dist })
  return true
}

function check_vocab_entry(
  vocab: string,
  term: string,
  max_dist: number,
  postings: readonly number[] | undefined,
  docs: Set<number>,
  typos: _TypoMatch[],
): void {
  if (matches_direct_vocab(vocab, term)) {
    add_postings(docs, postings)
    return
  }
  if (check_typo_vocab(vocab, term, max_dist, postings, docs, typos)) {
    return
  }
  if (fuzzy_subsequence_score(vocab, term) > 0) {
    add_postings(docs, postings)
  }
}

function lookup_term(
  index: SearchIndex,
  vocab_keys: readonly string[],
  term: string,
): _TermLookup {
  if (CJK_CHAR_RE.test(term)) {
    return { raw: term, docs: lookup_cjk_docs(index, term), typos: [] }
  }
  const docs = new Set<number>()
  const typos: _TypoMatch[] = []
  const max_dist = max_typo_distance(term)

  add_postings(docs, index.postings[term])
  for (const vocab of vocab_keys) {
    if (vocab === term) continue
    check_vocab_entry(
      vocab,
      term,
      max_dist,
      index.postings[vocab],
      docs,
      typos,
    )
  }
  const sorted_typos = typos
    .toSorted((a, b) => a.dist - b.dist || a.token.localeCompare(b.token))
    .slice(0, MAX_TYPO_EXPANSIONS)

  return { raw: term, docs, typos: sorted_typos }
}

function candidate_doc_ids(
  lookups: readonly _TermLookup[],
): readonly number[] {
  const [first, ...rest] = lookups

  if (!first) return []
  let ids = new Set(first.docs)

  for (const next of rest) {
    ids = intersect_sets(ids, next.docs)
    if (ids.size === 0) return []
  }
  return [...ids]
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

function score_typo_in_text(
  lower: string,
  typos: readonly _TypoMatch[],
  one_edit: number,
  two_edit: number,
): number {
  let best = 0

  for (const { token, dist } of typos) {
    if (!lower.includes(token)) continue
    const score = dist === 1 ? one_edit : two_edit

    if (score > best) best = score
  }
  return best
}

function score_short_field(
  text: string,
  lookup: _TermLookup,
  weights: readonly [number, number, number, number, number],
  typo_weights: readonly [number, number],
): number {
  const lower = text.toLowerCase()
  const { raw, typos } = lookup
  const [exact, prefix, word, sub, fuzzy] = weights

  if (lower === raw) return exact
  if (lower.startsWith(raw)) return prefix
  const direct = score_substring_or_fuzzy(lower, raw, word, sub, fuzzy)

  if (direct > 0) return direct
  return score_typo_in_text(lower, typos, typo_weights[0], typo_weights[1])
}

function score_body_field(
  text: string,
  lookup: _TermLookup,
  word: number,
  sub: number,
  typo_weights: readonly [number, number],
): number {
  const lower = text.toLowerCase()
  const index = lower.indexOf(lookup.raw)

  if (index !== -1) return is_word_start(lower, index) ? word : sub
  return score_typo_in_text(
    lower,
    lookup.typos,
    typo_weights[0],
    typo_weights[1],
  )
}

const TITLE_WEIGHTS: readonly [number, number, number, number, number] = [
  120, 90, 75, 55, 25,
]
const TITLE_TYPO: readonly [number, number] = [42, 28]
const HEADING_WEIGHTS: readonly [number, number, number, number, number] = [
  80, 60, 50, 36, 16,
]
const HEADING_TYPO: readonly [number, number] = [28, 18]
const CRUMB_WEIGHTS: readonly [number, number, number, number, number] = [
  44, 40, 32, 24, 10,
]
const CRUMB_TYPO: readonly [number, number] = [18, 12]
const BODY_TYPO: readonly [number, number] = [11, 7]
const CODE_TYPO: readonly [number, number] = [6, 4]

function best_crumb_score(
  breadcrumbs: readonly string[],
  lookup: _TermLookup,
): number {
  return breadcrumbs.reduce(
    (best, crumb) =>
      Math.max(
        best,
        score_short_field(crumb, lookup, CRUMB_WEIGHTS, CRUMB_TYPO),
      ),
    0,
  )
}

interface _SectionScore {
  readonly total: number
  readonly local: number
}

function score_section_local(
  section: SearchSection,
  lookup: _TermLookup,
): number {
  const heading = section.heading
    ? score_short_field(
        section.heading,
        lookup,
        HEADING_WEIGHTS,
        HEADING_TYPO,
      )
    : 0
  const text = section.text
    ? score_body_field(section.text, lookup, 22, 14, BODY_TYPO)
    : 0
  const code = section.code
    ? score_body_field(section.code, lookup, 12, 8, CODE_TYPO)
    : 0

  return Math.max(heading, text, code)
}

function score_section_term(
  record: SearchRecord,
  section: SearchSection,
  lookup: _TermLookup,
): _SectionScore {
  const local = score_section_local(section, lookup)
  const title = score_short_field(
    record.title,
    lookup,
    TITLE_WEIGHTS,
    TITLE_TYPO,
  )
  const crumb = best_crumb_score(record.breadcrumbs, lookup)
  const desc = record.description
    ? score_body_field(record.description, lookup, 22, 14, BODY_TYPO)
    : 0

  return { total: Math.max(title, crumb, desc, local), local }
}

function score_section(
  record: SearchRecord,
  section: SearchSection,
  lookups: readonly _TermLookup[],
): _SectionScore {
  let total = 0
  let local = 0

  for (const lookup of lookups) {
    const score = score_section_term(record, section, lookup)

    if (score.total === 0) return { total: 0, local: 0 }
    total += score.total
    local += score.local
  }

  return { total, local }
}

function highlight_terms_for(lookups: readonly _TermLookup[]): string[] {
  const out: string[] = []

  for (const lookup of lookups) {
    out.push(lookup.raw)
    for (const typo of lookup.typos) out.push(typo.token)
  }
  return out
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

interface _ScoredSection {
  readonly section: SearchSection
  readonly total: number
  readonly local: number
}

function has_term_match(
  text: string,
  highlight_terms: readonly string[],
): boolean {
  return text.length > 0 && first_match_index(text, highlight_terms) !== -1
}

function primary_snippet(
  record: SearchRecord,
  section: SearchSection,
): string {
  return section.text || (record.description ?? '')
}

function snippet_source(
  record: SearchRecord,
  section: SearchSection,
  highlight_terms: readonly string[],
): string {
  const primary = primary_snippet(record, section)
  const { code } = section

  if (!code || has_term_match(primary, highlight_terms)) return primary
  if (has_term_match(code, highlight_terms)) return code
  return primary || code
}

function format_hit(
  record: SearchRecord,
  section: SearchSection,
  score: number,
  highlight_terms: readonly string[],
): SearchHit {
  const body = snippet_source(record, section, highlight_terms)
  const { snippet, matches } = build_snippet(body, highlight_terms)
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

function is_distinct_section(a: SearchSection, b: SearchSection): boolean {
  return a.id !== b.id || a.heading !== b.heading
}

function can_add_secondary(
  chosen: readonly _ScoredSection[],
  entry: _ScoredSection,
  threshold: number,
): boolean {
  if (entry.local <= 0 || entry.total < threshold) return false
  return chosen.every((c) => is_distinct_section(c.section, entry.section))
}

function pick_page_sections(
  scored: readonly _ScoredSection[],
  max_per_page: number,
): _ScoredSection[] {
  const [best, ...rest] = scored

  if (!best) return []
  const chosen: _ScoredSection[] = [best]
  const threshold = best.total * SECONDARY_SCORE_RATIO

  for (const entry of rest) {
    if (chosen.length >= max_per_page) break
    if (can_add_secondary(chosen, entry, threshold)) chosen.push(entry)
  }
  return chosen
}

function hits_for_record(
  record: SearchRecord,
  lookups: readonly _TermLookup[],
  highlight_terms: readonly string[],
  max_per_page: number,
): SearchHit[] {
  const scored = section_candidates(record)
    .map((section): _ScoredSection => ({
      section,
      ...score_section(record, section, lookups),
    }))
    .filter((entry) => entry.total > 0)
    .toSorted((a, b) => b.total - a.total || b.local - a.local)

  return pick_page_sections(scored, max_per_page).map((entry) =>
    format_hit(record, entry.section, entry.total, highlight_terms),
  )
}

function matches_collection(
  record: SearchRecord,
  collection: string | undefined,
): boolean {
  return collection === undefined || record.collection === collection
}

function compare_hits(a: SearchHit, b: SearchHit): number {
  return b.score - a.score || a.title.localeCompare(b.title)
}

function filter_candidate_records(
  index: SearchIndex,
  doc_ids: readonly number[],
  collection: string | undefined,
): SearchRecord[] {
  return doc_ids
    .map((id) => index.records[id])
    .filter(
      (record): record is SearchRecord =>
        record !== undefined && matches_collection(record, collection),
    )
}

function resolve_search_limits(options: SearchOptions): {
  readonly limit: number
  readonly max_per_page: number
} {
  return {
    limit: options.limit ?? DEFAULT_LIMIT,
    max_per_page: Math.max(
      1,
      options.maxHitsPerPage ?? DEFAULT_MAX_HITS_PER_PAGE,
    ),
  }
}

/**
 * Zero-dependency client search engine over a pre-built v2 inverted index
 * (`SearchIndex`), supporting bounded Damerau-Levenshtein typo tolerance,
 * code-identifier indexing, CJK n-gram matching, collection filtering, and
 * multi-section hits per page.
 */
export function search_docs(
  index: SearchIndex,
  query: string,
  options: SearchOptions = {},
): readonly SearchHit[] {
  const terms = tokenize_query(query)

  if (terms.length === 0) return []
  const vocab_keys = Object.keys(index.postings)
  const lookups = terms.map((term) => lookup_term(index, vocab_keys, term))
  const doc_ids = candidate_doc_ids(lookups)

  if (doc_ids.length === 0) return []
  const highlight_terms = highlight_terms_for(lookups)
  const { limit, max_per_page } = resolve_search_limits(options)

  return filter_candidate_records(index, doc_ids, options.collection)
    .flatMap((record) =>
      hits_for_record(record, lookups, highlight_terms, max_per_page),
    )
    .toSorted(compare_hits)
    .slice(0, limit)
}

// Up to three digits, so names like `2026-recap` keep their number.
const PREFIX = /^(\d{1,3})-(.+)$/

/**
 * A path segment split into its optional order prefix and its name.
 */
export interface Segment {
  readonly raw: string
  readonly prefix?: number
  readonly name: string
}

export function parse_segment(raw: string): Segment {
  const match = PREFIX.exec(raw)

  if (!match) return { raw, name: raw }

  const [, prefix = '', name = raw] = match

  return { raw, prefix: Number(prefix), name }
}

/**
 * Returns true when a path segment acts as its folder's index page (`index`
 * or case-insensitive `README`).
 */
export function is_index_name(name: string): boolean {
  return name === 'index' || name.toLowerCase() === 'readme'
}

/**
 * Turns an entry key into its slug: prefixes are dropped from every segment
 * and a trailing `index` or `README` (case-insensitive) stands for its
 * folder.
 *
 * @example
 *   ;```ts
 *   slug_of('guide/02-basics/01-sheets') // 'guide/basics/sheets'
 *   slug_of('guide/index') // 'guide'
 *   slug_of('guide/README') // 'guide'
 *   slug_of('index') // ''
 *   ```
 */
export function slug_of(key: string): string {
  const names = key.split('/').map((raw) => parse_segment(raw).name)
  const last = names.at(-1)

  if (last !== undefined && is_index_name(last)) names.pop()

  return names.join('/')
}

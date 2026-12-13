import { resolve_string } from '#src/runtime.ts'

/**
 * Extracts `{param}` placeholder names from a template literal type.
 */
export type Placeholders<S extends string> =
  S extends `${string}{${infer Key}}${infer Rest}`
    ? Key | Placeholders<Rest>
    : never

export type TemplateParams<S extends string> = Readonly<
  Record<Placeholders<S>, string | number>
>

export type StringCaller<S extends string> = [Placeholders<S>] extends [
  never,
]
  ? () => string
  : (params: TemplateParams<S>) => string

export interface StringTree {
  readonly [key: string]: string | StringTree
}

export type StringsOf<T extends StringTree> = {
  readonly [K in keyof T]: T[K] extends string
    ? StringCaller<T[K]>
    : T[K] extends StringTree
      ? StringsOf<T[K]>
      : never
}

const PLACEHOLDER = /\{([a-zA-Z0-9_]+)\}/g

/**
 * Lists the unique sorted `{param}` placeholder names used in a template.
 */
export function extract_placeholders(template: string): string[] {
  const names = new Set<string>()

  for (const match of template.matchAll(PLACEHOLDER)) {
    const [, name] = match

    if (name) names.add(name)
  }

  return [...names].toSorted()
}

/**
 * Interpolates `{key}` placeholders in a string template. Missing keys stay
 * intact so partial translations never render `undefined`.
 */
export function format_template(
  template: string,
  params?: Readonly<Record<string, string | number>>,
): string {
  if (!params) return template

  return template.replace(PLACEHOLDER, (match, key: string) =>
    Object.hasOwn(params, key) ? String(params[key]) : match,
  )
}

function make_caller(
  path: readonly string[],
  fallback: string,
): (params?: Readonly<Record<string, string | number>>) => string {
  return (params) => {
    const raw = resolve_string(path) ?? fallback

    return format_template(raw, params)
  }
}

function build_tree(
  tree: StringTree,
  prefix: readonly string[],
): Record<string, unknown> {
  const out: Record<string, unknown> = {}

  for (const [key, value] of Object.entries(tree)) {
    const path = [...prefix, key]

    out[key] =
      typeof value === 'string'
        ? make_caller(path, value)
        : build_tree(value, path)
  }

  return out
}

export function strings<const T extends StringTree>(
  defaults: T,
): StringsOf<T>
export function strings<const T extends StringTree>(
  namespace: string,
  defaults: T,
): StringsOf<T>
/**
 * Declares co-located UI strings and `{param}` templates right inside a
 * component or module. Defaults work immediately with full TypeScript
 * parameter inference, are collected automatically by Prophecy during dev
 * HMR, build, and `prophecy check`, and resolve overrides from
 * `content/<locale>/_strings.toml` along the active locale's fallback
 * chain.
 *
 * @example
 *   const t = strings('stars', {
 *     label: 'GitHub Stars',
 *     count: '{count} {label} on {org}',
 *   })
 *   t.label()
 *   t.count({ count: 76, label: t.label(), org: 'ekesti' })
 */
export function strings<const T extends StringTree>(
  first: string | T,
  second?: T,
): StringsOf<T> {
  const namespace = typeof first === 'string' ? first : undefined
  const defaults = (typeof first === 'string' ? second : first) as T
  const prefix = namespace ? namespace.split('.').filter(Boolean) : []

  return build_tree(defaults, prefix) as StringsOf<T>
}

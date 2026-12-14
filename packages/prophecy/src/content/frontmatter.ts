import { readFile } from 'node:fs/promises'

import { parse_toml_frontmatter } from 'comark-toml'
import { TomlError } from 'smol-toml'

import { error, warn } from '#src/diagnostics.ts'
import type { Diagnostic } from '#src/diagnostics.ts'
import { frontmatter_schema } from '#src/spec/schema.ts'
import type { Frontmatter } from '#src/spec/schema.ts'

export interface ReadFrontmatter {
  readonly frontmatter: Frontmatter
  readonly diagnostics: readonly Diagnostic[]
}

const EMPTY: Frontmatter = frontmatter_schema.parse({})
const TOML_FRONTMATTER =
  /^\+\+\+[ \t]*\r?\n[\s\S]*?\r?\n\+\+\+[ \t]*(?:\r?\n|$)/
const YAML_FRONTMATTER = /^---[ \t]*\r?\n[\s\S]*?\r?\n---[ \t]*(?:\r?\n|$)/
const FENCE_OPEN = /^[ \t]{0,3}(`{3,}|~{3,})/
const H1_LINE = /^[ \t]{0,3}#[ \t]+(.+?)(?:[ \t]+#+)?[ \t]*$/

interface _Data {
  readonly data: unknown
  readonly body: string
  readonly diagnostics: Diagnostic[]
}

function strip_inline_markdown(raw: string): string {
  return raw
    .replace(/\s*\{#[^}]+\}\s*$/, '')
    .replace(/!\[([^\]]*)\]\([^)]*\)/g, '$1')
    .replace(/\[([^\]]+)\]\([^)]*\)/g, '$1')
    .replace(/`([^`]+)`/g, '$1')
    .replace(/\*\*([^*]+)\*\*/g, '$1')
    .replace(/__([^_]+)__/g, '$1')
    .replace(/~~([^~]+)~~/g, '$1')
    .replace(/\*([^*]+)\*/g, '$1')
    .replace(/(^|[^\w])_([^_]+)_(?=$|[^\w])/g, '$1$2')
    .replace(/\s+/g, ' ')
    .trim()
}

function strip_frontmatter(text: string): string {
  if (text.startsWith('+++')) return text.replace(TOML_FRONTMATTER, '')
  if (text.startsWith('---')) return text.replace(YAML_FRONTMATTER, '')
  return text
}

function closes_fence(marker: string, fence: string): boolean {
  return marker[0] === fence[0] && marker.length >= fence.length
}

function next_fence(
  line: string,
  fence: string | undefined,
): string | undefined {
  const match = FENCE_OPEN.exec(line)

  if (!match) return fence
  const [, marker = ''] = match

  if (!fence) return marker
  return closes_fence(marker, fence) ? undefined : fence
}

function heading_text(line: string): string | undefined {
  const match = H1_LINE.exec(line)

  if (!match) return undefined
  return strip_inline_markdown(match[1] ?? '') || undefined
}

/**
 * Extracts the first ATX `# H1` heading from Markdown text (ignoring
 * frontmatter and fenced code blocks), stripping inline Markdown syntax.
 */
export function extract_h1_title(text: string): string | undefined {
  let fence: string | undefined

  for (const line of strip_frontmatter(text).split(/\r?\n/)) {
    const updated = next_fence(line, fence)

    if (updated !== fence) {
      fence = updated
    } else if (!fence) {
      const title = heading_text(line)

      if (title) return title
    }
  }

  return undefined
}

function toml_result(text: string): _Data {
  const parsed = parse_toml_frontmatter(text)

  return parsed
    ? { data: parsed.data, body: parsed.content, diagnostics: [] }
    : { data: {}, body: text, diagnostics: [] }
}

function parse_toml_data(text: string, file: string): _Data {
  try {
    return toml_result(text)
  } catch (reason) {
    if (!(reason instanceof TomlError)) throw reason
    return {
      data: {},
      body: text,
      diagnostics: [error(reason.message, { file })],
    }
  }
}

function parse_data(text: string, file: string): _Data {
  if (!text.startsWith('---')) return parse_toml_data(text, file)

  return {
    data: {},
    body: text.replace(YAML_FRONTMATTER, ''),
    diagnostics: [
      warn('YAML frontmatter is ignored; write TOML between +++ lines', {
        file,
      }),
    ],
  }
}

function apply_title_fallback(
  frontmatter: Frontmatter,
  body: string,
): Frontmatter {
  if (frontmatter.title !== undefined) return frontmatter
  const title = extract_h1_title(body)

  return title === undefined ? frontmatter : { ...frontmatter, title }
}

/**
 * Reads only the frontmatter of an entry, without parsing its body. Falls
 * back to the first `# H1` heading when frontmatter omits `title`.
 */
export async function read_frontmatter(
  absolute: string,
  file: string,
): Promise<ReadFrontmatter> {
  const { data, body, diagnostics } = parse_data(
    await readFile(absolute, 'utf8'),
    file,
  )
  const parsed = frontmatter_schema.safeParse(data)

  if (parsed.success) {
    return {
      frontmatter: apply_title_fallback(parsed.data, body),
      diagnostics,
    }
  }

  return {
    frontmatter: EMPTY,
    diagnostics: [
      ...diagnostics,
      ...parsed.error.issues.map((issue) =>
        error(issue.message, { file, path: issue.path.join('.') }),
      ),
    ],
  }
}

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

interface _Data {
  readonly data: unknown
  readonly diagnostics: Diagnostic[]
}

function parse_toml_data(text: string, file: string): _Data {
  try {
    return {
      data: parse_toml_frontmatter(text)?.data ?? {},
      diagnostics: [],
    }
  } catch (reason) {
    if (!(reason instanceof TomlError)) throw reason
    return { data: {}, diagnostics: [error(reason.message, { file })] }
  }
}

function parse_data(text: string, file: string): _Data {
  if (!text.startsWith('---')) return parse_toml_data(text, file)

  return {
    data: {},
    diagnostics: [
      warn('YAML frontmatter is ignored; write TOML between +++ lines', {
        file,
      }),
    ],
  }
}

/**
 * Reads only the frontmatter of an entry, without parsing its body.
 */
export async function read_frontmatter(
  absolute: string,
  file: string,
): Promise<ReadFrontmatter> {
  const { data, diagnostics } = parse_data(
    await readFile(absolute, 'utf8'),
    file,
  )
  const parsed = frontmatter_schema.safeParse(data)

  if (parsed.success) return { frontmatter: parsed.data, diagnostics }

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

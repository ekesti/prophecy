import { afterAll } from 'bun:test'
import { mkdir, mkdtemp, rm, writeFile } from 'node:fs/promises'
import { tmpdir } from 'node:os'
import { dirname, join } from 'node:path'

import type { Diagnostic } from '#src/diagnostics.ts'

const made: string[] = []

afterAll(async () => {
  await Promise.all(
    made.map((dir) => rm(dir, { recursive: true, force: true })),
  )
})

/**
 * Writes a throwaway site from a map of relative paths to contents.
 */
export async function make_site(
  files: Readonly<Record<string, string>>,
): Promise<string> {
  const root = await mkdtemp(join(tmpdir(), 'prophecy-'))

  made.push(root)
  await Promise.all(
    Object.entries(files).map(async ([path, text]) => {
      const absolute = join(root, path)

      await mkdir(dirname(absolute), { recursive: true })
      await writeFile(absolute, text)
    }),
  )
  return root
}

export const MINIMAL = 'prophecy = 1\n[site]\nid = "tiny"\ntitle = "Tiny"\n'

export const MULTI = `prophecy = 1
[site]
id = "tiny"
title = "Tiny"
[i18n]
locales = ["en", "ja", "zh-Hans", "zh-Hant"]
fallback = { zh-Hant = "zh-Hans" }
`

/**
 * Diagnostic messages, for compact assertions.
 */
export function messages(diagnostics: readonly Diagnostic[]): string[] {
  return diagnostics.map(({ message }) => message)
}

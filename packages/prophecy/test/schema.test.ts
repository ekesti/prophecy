import { describe, expect, it } from 'bun:test'
import { readFile } from 'node:fs/promises'

import { render_schemas } from '../scripts/schema.ts'

describe('JSON Schemas', () => {
  it('match the committed files; run `bun run schema` after changes', async () => {
    const rendered = Object.entries(render_schemas())
    const committed = await Promise.all(
      rendered.map(([name]) =>
        readFile(new URL(`../schema/${name}`, import.meta.url), 'utf8'),
      ),
    )

    expect(committed).toEqual(rendered.map(([, text]) => text))
  })
})

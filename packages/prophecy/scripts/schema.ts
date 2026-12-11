import { mkdir, writeFile } from 'node:fs/promises'

import { z } from 'zod'

import { collection_schema, spec_schema } from '#src/spec/schema.ts'

/**
 * Renders the JSON Schemas editors read through `#:schema`.
 */
export function render_schemas(): Record<string, string> {
  const render = (schema: z.ZodType): string =>
    `${JSON.stringify(z.toJSONSchema(schema, { io: 'input' }), null, 2)}\n`

  return {
    'prophecy.schema.json': render(spec_schema),
    'collection.schema.json': render(collection_schema),
  }
}

if (import.meta.main) {
  const dir = new URL('../schema/', import.meta.url)

  await mkdir(dir, { recursive: true })
  await Promise.all(
    Object.entries(render_schemas()).map(([name, text]) =>
      writeFile(new URL(name, dir), text),
    ),
  )
}

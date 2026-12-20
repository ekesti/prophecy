import { mkdir, writeFile } from 'node:fs/promises'

import { z } from 'zod'

import {
  collection_schema,
  docs_collection_schema,
  frontmatter_schema,
  spec_schema,
} from '#src/spec/schema.ts'

const published_collection_schema = z.union([
  docs_collection_schema,
  collection_schema,
])

const published_spec_schema = spec_schema.extend({
  collections: z
    .record(z.string(), published_collection_schema)
    .default({}),
})

function to_json_schema(schema: z.ZodType): string {
  const json = z.toJSONSchema(schema, {
    io: 'input',
    unrepresentable: 'any',
    override(ctx) {
      if (ctx.zodSchema instanceof z.ZodDate) {
        ctx.jsonSchema.type = 'string'
        ctx.jsonSchema.format = 'date-time'
      }
    },
  })

  return `${JSON.stringify(json, null, 2)}\n`
}

/**
 * Renders the JSON Schemas editors read through `#:schema`.
 */
export function render_schemas(): Record<string, string> {
  return {
    'prophecy.schema.json': to_json_schema(published_spec_schema),
    'collection.schema.json': to_json_schema(published_collection_schema),
    'frontmatter.schema.json': to_json_schema(frontmatter_schema),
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

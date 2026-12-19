import { z } from 'zod'

/**
 * The spec format this release reads.
 */
export const SPEC_FORMAT = 1

const ID = /^[a-z0-9](?:[a-z0-9-]*[a-z0-9])?$/

const id = z
  .string()
  .regex(ID, 'Use lowercase letters, digits and inner hyphens')

/**
 * A plain string, or a table of translations keyed by locale.
 */
export const localized = z.union(
  [z.string(), z.record(z.string(), z.string())],
  { error: 'Expected a string or a table of strings keyed by locale' },
)

/**
 * One file, a file per scheme, or one SVG tinted per scheme.
 */
export const icon = z.union(
  [
    z.string(),
    z.strictObject({ light: z.string(), dark: z.string() }),
    z.strictObject({
      svg: z.string(),
      tint: z.string().default('accent'),
    }),
  ],
  {
    error:
      'Expected a path, { light, dark } paths, or { svg, tint } for a tinted SVG',
  },
)

/**
 * A collection table; unknown keys are options of its preset.
 */
export const collection_schema = z.looseObject({
  preset: z.string().min(1),
  title: localized.optional(),
  source: z.string().min(1).optional(),
  order: z.record(z.string(), z.array(z.string())).optional(),
})

/**
 * Table-of-contents setting for a docs collection.
 */
export const docs_toc_schema = z.union([
  z.boolean(),
  z.strictObject({
    depth: z.number().int().min(1).max(5).default(3),
  }),
])

/**
 * Options supported by collections using `preset = "docs"`.
 */
export const docs_collection_schema = collection_schema.extend({
  toc: docs_toc_schema.default({ depth: 3 }),
  edit_link: z.boolean().default(true),
  pagination: z.boolean().default(true),
  breadcrumbs: z.boolean().default(true),
  search: z.boolean().default(true),
})

export const spec_schema = z.strictObject({
  prophecy: z.literal(SPEC_FORMAT),
  site: z.strictObject({
    id,
    origin: z.url().optional(),
    title: localized,
    description: localized.optional(),
    preset: z.string().min(1).optional(),
    icon: icon.optional(),
    image: z.string().optional(),
    twitter: z.string().optional(),
    logo: z.union([z.literal(false), icon]).optional(),
    secondary_logo: icon.optional(),
  }),
  i18n: z
    .strictObject({
      default: z.string().default('en'),
      locales: z.array(z.string()).min(1).optional(),
      fallback: z.record(z.string(), z.string()).default({}),
    })
    .prefault({}),
  collections: z.record(id, collection_schema).default({}),
  nav: z
    .array(
      z.strictObject({
        to: z.string().min(1),
        label: localized.optional(),
      }),
    )
    .default([]),
  repo: z
    .strictObject({
      url: z.url(),
      branch: z.string().default('main'),
      dir: z.string().default(''),
    })
    .optional(),
  theme: z
    .strictObject({
      accent: z.string().optional(),
      scheme: z.enum(['auto', 'light', 'dark']).default('auto'),
      fonts: z
        .strictObject({
          display: z.string().min(1).optional(),
          sans: z.string().min(1).optional(),
          mono: z.string().min(1).optional(),
        })
        .optional(),
    })
    .prefault({}),
  footer: z
    .strictObject({
      note: localized.optional(),
      groups: z
        .array(
          z.strictObject({
            title: localized,
            links: z
              .array(
                z.strictObject({ to: z.string().min(1), label: localized }),
              )
              .default([]),
          }),
        )
        .default([]),
    })
    .optional(),
  build: z
    .strictObject({
      adapter: z
        .enum(['static', 'vercel', 'node', 'auto'])
        .default('static'),
      out: z.string().min(1).default('build'),
    })
    .prefault({}),
  versions: z
    .array(
      z.strictObject({
        label: localized,
        url: z.url().optional(),
        current: z.boolean().default(false),
      }),
    )
    .default([]),
  seo: z
    .strictObject({
      sitemap: z.boolean().default(true),
      robots: z.boolean().default(true),
      llms: z.boolean().default(true),
      markdown: z.boolean().default(true),
      json_ld: z.boolean().default(true),
      noindex_fallback: z.boolean().default(true),
      rss: z.boolean().default(false),
    })
    .prefault({}),
})

/**
 * Base frontmatter; presets add their own keys.
 */
export const frontmatter_schema = z.looseObject({
  title: z.string().optional(),
  description: z.string().optional(),
  nav_title: z.string().optional(),
  layout: z.string().optional(),
  draft: z.boolean().default(false),
  noindex: z.boolean().default(false),
  date: z.date().optional(),
  updated: z.date().optional(),
  image: z.string().optional(),
  author: z.string().optional(),
})

export type Localized = z.output<typeof localized>
export type Icon = z.output<typeof icon>
export type SiteLogo = Icon | false
export type CollectionSpec = z.output<typeof collection_schema>
export type DocsCollectionOptions = z.output<typeof docs_collection_schema>
export type RawSpec = z.output<typeof spec_schema>
export type SeoSpec = RawSpec['seo']
export type Frontmatter = z.output<typeof frontmatter_schema>

/**
 * The spec once collections are merged and defaults are settled.
 */
export interface Spec extends Omit<RawSpec, 'i18n' | 'collections'> {
  readonly i18n: {
    readonly default: string
    readonly locales: readonly string[]
    readonly fallback: Readonly<Record<string, string>>
  }
  readonly collections: Readonly<Record<string, CollectionSpec>>
}

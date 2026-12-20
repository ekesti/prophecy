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

export const KNOWN_SITE_PRESETS = ['docs'] as const
export const KNOWN_COLLECTION_PRESETS = ['docs', 'blog', 'pages'] as const

/**
 * Social link entry for `[site].social`.
 */
export const social_schema = z.strictObject({
  label: localized.optional(),
  icon: z.string().optional(),
  href: z.url(),
})

const HEAD_ATTR_NAME = /^[a-zA-Z][a-zA-Z0-9:-]*$/
const EVENT_HANDLER_ATTR = /^on/i

const head_attr_name = z
  .string()
  .regex(HEAD_ATTR_NAME, 'Invalid HTML attribute name')
  .refine(
    (name) => !EVENT_HANDLER_ATTR.test(name),
    'Inline event handler attributes (on*) are not allowed in [[head]]',
  )

const head_attrs_schema = z
  .record(head_attr_name, z.union([z.string(), z.boolean()]))
  .default({})

/**
 * Custom `<head>` element injected into every page (`[[head]]`).
 * Discriminated by `tag`: void tags (`link`, `meta`) forbid `content`;
 * attribute names are restricted to valid HTML names and `on*` handlers are
 * rejected.
 */
export const head_tag_schema = z.discriminatedUnion('tag', [
  z.strictObject({
    tag: z.literal('link'),
    attrs: head_attrs_schema,
    content: z.never().optional(),
  }),
  z.strictObject({
    tag: z.literal('meta'),
    attrs: head_attrs_schema,
    content: z.never().optional(),
  }),
  z.strictObject({
    tag: z.literal('script'),
    attrs: head_attrs_schema,
    content: z.string().optional(),
  }),
])

/**
 * Parameterized `[theme.brand]` object form (`from` specifier + brand
 * factory options) for zero-TS `prophecy.toml` configuration.
 */
export const brand_config_schema = z.looseObject({
  from: z.string().min(1),
})

/**
 * `[theme].brand` configuration: a module specifier string or a `{ from,
 * ...options }` object passed to the brand module's factory export.
 */
export const theme_brand_schema = z.union([
  z.string().min(1),
  brand_config_schema,
])

/**
 * Site-wide announcement banner (`[banner]`).
 */
export const banner_schema = z.strictObject({
  id: z.string().min(1),
  text: localized,
  to: z.string().min(1).optional(),
  tone: z.enum(['info', 'accent', 'warning']).default('accent'),
  dismissible: z.boolean().default(true),
})

/**
 * Navigation group configuration inside a docs collection
 * (`[groups.<name>]`).
 */
export const docs_group_schema = z.strictObject({
  title: localized.optional(),
  collapsed: z.boolean().default(false),
  badge: z.string().optional(),
})

/**
 * A collection table; unknown keys are options of non-docs presets.
 * Collections using `preset = "docs"` are validated strictly against
 * `docs_collection_schema`.
 */
export const collection_schema = z.looseObject({
  preset: z.string().min(1),
  title: localized.optional(),
  source: z.string().min(1).optional(),
  order: z.record(z.string(), z.array(z.string())).optional(),
})

/**
 * Table-of-contents setting for a docs collection or page.
 */
export const docs_toc_schema = z.union([
  z.boolean(),
  z.strictObject({
    depth: z.number().int().min(1).max(5).default(3),
  }),
])

/**
 * Strict options supported by collections using `preset = "docs"`.
 */
export const docs_collection_schema = z.strictObject({
  preset: z.literal('docs'),
  title: localized.optional(),
  source: z.string().min(1).optional(),
  order: z.record(z.string(), z.array(z.string())).optional(),
  toc: docs_toc_schema.default({ depth: 3 }),
  edit_link: z.boolean().default(true),
  pagination: z.boolean().default(true),
  breadcrumbs: z.boolean().default(true),
  search: z.boolean().default(true),
  last_updated: z.boolean().default(false),
  ai_actions: z.boolean().default(true),
  image_zoom: z.boolean().default(true),
  groups: z.record(z.string(), docs_group_schema).default({}),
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
    social: z.array(social_schema).default([]),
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
      accent_dark: z.string().optional(),
      scheme: z.enum(['auto', 'light', 'dark']).default('auto'),
      grain: z.boolean().default(true),
      css: z.string().min(1).optional(),
      brand: theme_brand_schema.optional(),
      fonts: z
        .strictObject({
          display: z.string().min(1).optional(),
          sans: z.string().min(1).optional(),
          mono: z.string().min(1).optional(),
        })
        .optional(),
    })
    .prefault({}),
  head: z.array(head_tag_schema).default([]),
  banner: banner_schema.optional(),
  vars: z
    .record(z.string(), z.union([z.string(), z.number(), z.boolean()]))
    .default({}),
  plugins: z.array(z.string().min(1)).default([]),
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
 * Formalized frontmatter schema for Markdown pages. Extra custom keys are
 * preserved while all standard Prophecy keys are strictly typed.
 */
export const frontmatter_schema = z.looseObject({
  title: z.string().optional(),
  description: z.string().optional(),
  nav_title: z.string().optional(),
  layout: z.enum(['docs', 'landing', 'page']).optional(),
  draft: z.boolean().default(false),
  noindex: z.boolean().default(false),
  date: z.date().optional(),
  updated: z.date().optional(),
  image: z.string().optional(),
  cover: z.string().optional(),
  author: z.string().optional(),
  badge: z.string().optional(),
  collapsed: z.boolean().optional(),
  toc: docs_toc_schema.optional(),
  prev: z.union([z.literal(false), z.string().min(1)]).optional(),
  next: z.union([z.literal(false), z.string().min(1)]).optional(),
  edit_link: z.boolean().optional(),
})

export type Localized = z.output<typeof localized>
export type Icon = z.output<typeof icon>
export type SiteLogo = Icon | false
export type SocialLink = z.output<typeof social_schema>
export type HeadTag = z.output<typeof head_tag_schema>
export type BrandConfig = z.output<typeof brand_config_schema>
export type ThemeBrand = z.output<typeof theme_brand_schema>
export type BannerSpec = z.output<typeof banner_schema>
export type DocsGroupOptions = z.output<typeof docs_group_schema>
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

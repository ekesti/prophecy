+++
cover = "/relay.webp"
title = "Configuration & CLI Reference"
nav_title = "Configuration & CLI"
description = "Exhaustive reference for prophecy.toml, collection TOML files, Markdown frontmatter, JSON Schemas, and every Prophecy CLI command and flag."
badge = "Reference"
+++

# Configuration & CLI Reference

Prophecy validates `prophecy.toml`, every `content/<id>.toml`, every Markdown frontmatter block, and every page body before building. Run `prophecy check --strict` at any time to validate your site without producing build output.

::inline-toc{depth=2}
::

## Site spec (`prophecy.toml`)

Every Prophecy site starts with `prophecy.toml` at the site root. All tables use strict validation (`spec_schema`) so typos in configuration keys fail immediately with a pointed diagnostic.

### Format & `[site]`

::param-field
+++
name = "prophecy"
type = "1"
required = true
+++
Spec format version. Prophecy `0.2.0` accepts only `1`.
::

::param-field
+++
name = "site.id"
type = "string"
required = true
+++
Unique site identifier matching `/^[a-z0-9](?:[a-z0-9-]*[a-z0-9])?$/` (lowercase letters, digits, and inner hyphens).
::

::param-field
+++
name = "site.origin"
type = "string (URL)"
+++
Canonical production origin (for example `"https://docs.example.com"`). Required to emit absolute canonical URLs, `sitemap.xml`, the `Sitemap:` line in `robots.txt`, absolute `llms.txt` links, and optional `feed.xml`.
::

::param-field
+++
name = "site.title"
type = "string | Record<locale, string>"
required = true
+++
Site title shown in the header, footer, `<title>`, Open Graph tags, and JSON-LD `WebSite` node. Accepts a plain string or a locale table.
::

::param-field
+++
name = "site.description"
type = "string | Record<locale, string>"
+++
Fallback meta description and footer summary shown when a page omits its own `description`.
::

::param-field
+++
name = "site.preset"
type = "'docs' | string"
+++
Optional site-wide default preset. Omit to activate `docs` selectively per collection (`content/<id>.toml`) or per page (`layout = "docs"`).
::

::param-field
+++
name = "site.icon"
type = "string | { light: string, dark: string } | { svg: string, tint?: string }"
+++
Favicon rendered as `<link rel="icon">` (supports scheme-aware `{ light, dark }` pairs or a single path/SVG).
::

::param-field
+++
name = "site.logo / site.secondary_logo"
type = "false | string | { light: string, dark: string } | { svg: string, tint?: string }"
+++
Primary header brand mark (set `logo = false` to suppress a brand layer's default mark) and optional secondary mark separated by a hairline divider. `{ svg = "/mark.svg", tint = "currentColor" }` renders a CSS-masked vector mark (`tint` defaults to `"accent"`).
::

::param-field
+++
name = "site.image / site.twitter"
type = "string"
+++
Default Open Graph / Twitter share image path (`image`) and site Twitter/X handle (`twitter`, e.g. `"@ekesti"`).
::

::param-field
+++
name = "site.social"
type = "Array<{ label?: Localized, icon?: string, href: string }>"
default = "[]"
+++
External profile links declared via `[[site.social]]`, rendered in the header, mobile menu, and footer. Icons are inferred from the URL host when `icon` is omitted.
::

### Internationalization (`[i18n]`)

::param-field
+++
name = "i18n.default"
type = "string"
default = '"en"'
+++
Canonical BCP 47 tag for the default locale. Default-locale routes have no URL prefix.
::

::param-field
+++
name = "i18n.locales"
type = "string[]"
default = '["en"]'
+++
Supported BCP 47 locales. Omit `[i18n]` (or keep a single locale) to use the flat single-locale layout directly under `content/`. Add multiple locales to use `content/<locale>/` directories and enable the footer `LocaleSwitcher`.
::

::param-field
+++
name = "i18n.fallback"
type = "Record<string, string>"
default = "{}"
+++
Optional explicit fallback hops resolved before falling back to `i18n.default` (for example `zh-Hant = "zh-Hans"`).
::

### Navigation, repository & versions (`[[nav]]`, `[repo]`, `[[versions]]`)

::param-field
+++
name = "nav"
type = "Array<{ to: string, label?: Localized }>"
default = "[]"
+++
Primary top-bar navigation items declared via `[[nav]]`. `to` can be a collection ID (`"guides"`), an internal path (`"/changelog"`), or an external URL. Omit `label` to inherit a collection's localized title.
::

::param-field
+++
name = "repo"
type = "{ url: string, branch?: string, dir?: string }"
+++
Source repository metadata powering "Edit this page" links (GitHub, GitLab, Codeberg, Bitbucket), JSON-LD `SoftwareSourceCode`, header/footer forge icons, and relative links escaping mounted collections. `branch` defaults to `"main"`; `dir` defaults to `""`.
::

::param-field
+++
name = "versions"
type = "Array<{ label: Localized, url?: string, current?: boolean }>"
default = "[]"
+++
Version switcher entries declared via `[[versions]]`. At most one entry may set `current = true`.
::

### Theme, banner, variables, head & plugins

::param-field
+++
name = "theme"
type = "{ scheme?: 'auto' | 'light' | 'dark', accent?: string, accent_dark?: string, grain?: boolean, css?: string, brand?: string | { from: string, [key: string]: unknown }, fonts?: { display?: string, sans?: string, mono?: string } }"
default = '{ scheme = "auto", grain = true }'
+++
Visual configuration. `brand` loads a `ProphecyBrandLayer` into `@layer prophecy.brand` (either a bare module specifier or a `{ from, ...options }` factory table). `css` loads a custom stylesheet into `@layer prophecy.user`.
::

::param-field
+++
name = "banner"
type = "{ id: string, text: Localized, to?: string, tone?: 'info' | 'accent' | 'warning', dismissible?: boolean }"
+++
Site-wide announcement bar (`[banner]`) displayed above the header. Dismissal persists in `localStorage` under `id` (`dismissible` defaults to `true`, `tone` defaults to `"accent"`).
::

::param-field
+++
name = "vars"
type = "Record<string, string | number | boolean>"
default = "{}"
+++
Template variables interpolated across Markdown prose (`{{key}}`) and `.md` mirrors. Escape with `\{{key}}`. Fenced code blocks opt in via a standalone `vars` fence meta token.
::

::param-field
+++
name = "head"
type = "Array<{ tag: 'link' | 'meta' | 'script', attrs?: Record<string, string | boolean>, content?: string }>"
default = "[]"
+++
Global `<head>` elements declared via `[[head]]`. Void tags (`link`, `meta`) forbid `content`; attribute names are validated and inline `on*` event handler attributes are rejected.
::

::param-field
+++
name = "plugins"
type = "string[]"
default = "[]"
+++
Prophecy plugin package specifiers or relative module paths (e.g. `["@ekesti/prophecy-benchmark"]`). Merged with any plugins configured in `prophecy.config.ts`.
::

### Footer, SEO & build (`[footer]`, `[seo]`, `[build]`)

::param-field
+++
name = "footer"
type = "{ note?: Localized, groups?: Array<{ title: Localized, links: Array<{ to: string, label: Localized }> }> }"
+++
Dark torn-edge site footer rendered on every page. Configure `note` for copyright or legal fine print, and `[[footer.groups]]` for multi-column navigation links (up to 3 balanced columns alongside the site title and description).
::

::param-field
+++
name = "seo"
type = "{ sitemap?: boolean, robots?: boolean, llms?: boolean, markdown?: boolean, json_ld?: boolean, noindex_fallback?: boolean, rss?: boolean }"
default = "{ sitemap = true, robots = true, llms = true, markdown = true, json_ld = true, noindex_fallback = true, rss = false }"
+++
Controls generated discovery routes (`/sitemap.xml`, `/robots.txt`, `/llms.txt`, `/llms-full.txt`, `/<slug>.md`, `/feed.xml`), `Accept: text/markdown` content negotiation, Schema.org JSON-LD output, and `noindex, follow` on untranslated fallback pages.
::

::param-field
+++
name = "build"
type = "{ adapter?: 'static' | 'vercel' | 'node' | 'auto', out?: string }"
default = '{ adapter = "static", out = "build" }'
+++
SvelteKit deployment adapter and output directory relative to the site root. For adapters outside the built-in enum (such as Cloudflare or Netlify), pass an `Adapter` instance via `prophecy.config.ts`.
::

::param-field
+++
name = "collections"
type = "Record<id, CollectionSpec>"
default = "{}"
+++
Optional inline collection definitions (`[collections.guides]`). Most sites prefer placing one file per collection at `content/<id>.toml`, which Prophecy discovers and merges automatically.
::

## Collection spec (`content/<id>.toml`)

Collections declaring `preset = "docs"` are validated strictly against `docs_collection_schema`:

| Field          | Type                                         | Default         | Description                                                                                          |
| -------------- | -------------------------------------------- | --------------- | ---------------------------------------------------------------------------------------------------- |
| `preset`       | `"docs"`{.ts-type}                           | —               | Activates `DocsLayout`, sidebar tree, ToC rail, search indexing, and page AI actions.                |
| `title`        | `Localized`{.ts-type}                        | Humanized ID    | Display label in top navigation, sidebar collection header, breadcrumbs, and `llms.txt`.             |
| `source`       | `string`{.ts-type}                           | —               | Optional external content directory relative to the site root (for mounting sibling monorepo docs).  |
| `order`        | `Record<string, string[]>`{.ts-type}         | —               | Explicit entry order per folder (`"."` for root). Supports `"---Label---"` and `"------"` dividers.  |
| `groups`       | `Record<string, DocsGroupOptions>`{.ts-type} | `{}`            | Per-folder sidebar group metadata (`title`, `collapsed = false`, `badge`) under `[groups.<path>]`.   |
| `toc`          | `boolean \| { depth: 1..5 }`{.ts-type}       | `{ depth = 3 }` | Controls Table of Contents visibility and heading depth (`3` collects `h2` through `h4`).            |
| `edit_link`    | `boolean`{.ts-type}                          | `true`          | Shows the repository edit link in the page footer when `[repo]` is configured.                       |
| `pagination`   | `boolean`{.ts-type}                          | `true`          | Renders depth-first previous and next page links in the page footer.                                 |
| `breadcrumbs`  | `boolean`{.ts-type}                          | `true`          | Renders the hierarchical breadcrumb trail above the page heading.                                    |
| `search`       | `boolean`{.ts-type}                          | `true`          | Includes this collection's entries in the per-locale inverted search index.                          |
| `last_updated` | `boolean`{.ts-type}                          | `false`         | Displays last-updated dates from frontmatter `updated` or batched Git commit history.                |
| `ai_actions`   | `boolean`{.ts-type}                          | `true`          | Shows Copy Markdown, View Markdown, Open in Claude, and Open in ChatGPT controls in the page header. |
| `image_zoom`   | `boolean`{.ts-type}                          | `true`          | Enables click-to-zoom native `<dialog>` lightbox on `ProseImg` images.                               |

## Entry frontmatter (`+++ ... +++`)

Standard frontmatter keys are validated by `frontmatter_schema`; additional custom keys are preserved cleanly on `entry.frontmatter`.

| Key           | Type                                      | Default | Description                                                                        |
| ------------- | ----------------------------------------- | ------- | ---------------------------------------------------------------------------------- |
| `title`       | `string`{.ts-type}                        | —       | Page title and `<title>` override (falls back to leading `# H1`).                  |
| `description` | `string`{.ts-type}                        | —       | Page lead subtitle, meta description, and `llms.txt` summary.                      |
| `nav_title`   | `string`{.ts-type}                        | —       | Compact label for sidebar tree items and prev/next pagination links.               |
| `layout`      | `"docs" \| "landing" \| "page"`{.ts-type} | —       | Selects `DocsLayout`, `LandingLayout`, or standalone full-width `PageLayout`.      |
| `draft`       | `boolean`{.ts-type}                       | `false` | Excludes the page from production builds and discovery outputs.                    |
| `noindex`     | `boolean`{.ts-type}                       | `false` | Emits `noindex, follow` and omits the page from `sitemap.xml`, `llms.txt`, `.md`.  |
| `date`        | `Date`{.ts-type}                          | —       | Publication date (TOML date literal, e.g. `2026-04-01`); populates RSS `pubDate`.  |
| `updated`     | `Date`{.ts-type}                          | —       | Explicit modification timestamp overriding Git `last_updated` history.             |
| `image`       | `string`{.ts-type}                        | —       | Explicit Open Graph / Twitter share image URL or path.                             |
| `cover`       | `string`{.ts-type}                        | —       | Decorative header illustration path; also used as fallback social image.           |
| `author`      | `string`{.ts-type}                        | —       | Author name emitted in Open Graph article tags and JSON-LD `Person` node.          |
| `badge`       | `string`{.ts-type}                        | —       | Short sidebar pill badge (also shown above the title when breadcrumbs are absent). |
| `collapsed`   | `boolean`{.ts-type}                       | —       | Collapses a folder section by default in the sidebar tree.                         |
| `toc`         | `boolean \| { depth: 1..5 }`{.ts-type}    | —       | Page-level override for Table of Contents visibility or depth.                     |
| `prev`        | `false \| string`{.ts-type}               | —       | Hides (`false`) or overrides the previous pagination target slug/path.             |
| `next`        | `false \| string`{.ts-type}               | —       | Hides (`false`) or overrides the next pagination target slug/path.                 |
| `edit_link`   | `boolean`{.ts-type}                       | —       | Set `false` to hide the repository edit link on this page.                         |

## JSON Schemas & editor autocomplete

`@ekesti/prophecy` ships generated JSON Schema files inside `node_modules/@ekesti/prophecy/schema/`:

- `prophecy.schema.json` — validates `prophecy.toml`
- `collection.schema.json` — validates `content/<id>.toml`
- `frontmatter.schema.json` — validates Markdown `+++` frontmatter

Add a `#:schema` directive on line 1 of any TOML file for instant hover docs and validation in editors using Taplo / Even Better TOML:

```toml [prophecy.toml]
#:schema ./node_modules/@ekesti/prophecy/schema/prophecy.schema.json
prophecy = 1
```

## CLI commands & flags

All `prophecy` subcommands (except `init`, which takes `[dir]`) share the `project` snippet: an optional positional `[dir]` (defaults to `"."`) and `-c, --config <path>` (defaults to `"prophecy.toml"`).

### `prophecy init [dir]`

Scaffolds a minimal zero-TS site (`prophecy.toml`, `content/index.md`, `package.json`).

| Flag              | Default        | Description                                           |
| ----------------- | -------------- | ----------------------------------------------------- |
| `--title <title>` | Directory name | Initial `[site].title` and welcome heading.           |
| `--force`         | `false`        | Overwrite existing scaffold files if already present. |

### `prophecy dev [dir]`

Starts the Vite + SvelteKit development server with granular Markdown HMR.

| Flag               | Default         | Description                                                   |
| ------------------ | --------------- | ------------------------------------------------------------- |
| `-c, --config`     | `prophecy.toml` | Path to the spec file relative to `dir`.                      |
| `-p, --port <num>` | `4179`          | Listening port (`1`–`65535`).                                 |
| `--host <addr>`    | —               | Bind address (pass `0.0.0.0` to expose on the local network). |
| `-o, --open`       | `false`         | Open the site in the default browser once ready.              |

### `prophecy check [dir]`

Validates the site spec, collection order lists, cross-locale identity, `_data` references, `_strings.toml` keys & placeholders, internal links & `#anchors`, `[[nav]]` & `[footer]` links, static & co-located assets, MDC component tags, Mermaid syntax, and Blueprint schematics.

| Flag           | Default         | Description                                                               |
| -------------- | --------------- | ------------------------------------------------------------------------- |
| `-c, --config` | `prophecy.toml` | Path to the spec file relative to `dir`.                                  |
| `--coverage`   | `false`         | Print per-locale translation progress for pages, `_data`, and `_strings`. |
| `--strict`     | `false`         | Treat warnings as build-failing errors.                                   |
| `--drafts`     | `true`          | Include entries marked `draft = true` during validation.                  |

### `prophecy build [dir]`

Validates and builds the site using `[build].adapter` (or the custom adapter in `prophecy.config.ts`).

| Flag           | Default         | Description                                                    |
| -------------- | --------------- | -------------------------------------------------------------- |
| `-c, --config` | `prophecy.toml` | Path to the spec file relative to `dir`.                       |
| `--out <dir>`  | `build`         | Output directory for static builds, relative to the site root. |

### `prophecy preview [dir]`

Serves the last production build locally as it will be deployed.

| Flag               | Default         | Description                                  |
| ------------------ | --------------- | -------------------------------------------- |
| `-c, --config`     | `prophecy.toml` | Path to the spec file relative to `dir`.     |
| `-p, --port <num>` | `4179`          | Listening port (`1`–`65535`).                |
| `--host <addr>`    | —               | Bind address.                                |
| `-o, --open`       | `false`         | Open the preview URL in the default browser. |

### `prophecy sync [dir]`

Materializes `.prophecy/app/`, writes `.prophecy/env.d.ts` and `.prophecy/tsconfig.json`, and runs `svelte-kit sync` for TypeScript checking (`svelte-check` / `tsc`).

| Flag           | Default         | Description                              |
| -------------- | --------------- | ---------------------------------------- |
| `-c, --config` | `prophecy.toml` | Path to the spec file relative to `dir`. |

```bash
# Strict CI check with translation coverage report
prophecy check sites/docs --coverage --strict

# Production static build to a custom output folder
prophecy build sites/docs --out dist
```

Continue to [Built-in Components](./components.md) to see live examples and prop references for every bundled Comark MDC component.

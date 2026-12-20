+++
cover = "/relay.webp"
title = "Spec & CLI Reference"
nav_title = "Spec & CLI"
description = "Site settings, collection options, frontmatter keys, and CLI flags."
badge = "Reference"
+++

# Spec & CLI Reference

Prophecy validates `prophecy.toml` and each `content/<id>.toml` before building. Run `prophecy check` to validate without building.

## Site spec (`prophecy.toml`)

::param-field
+++
name = "prophecy"
type = "1"
required = true
+++
Spec format version. This release accepts only `1`.
::

::param-field
+++
name = "site.id"
type = "string"
required = true
+++
Unique site ID. Use `a–z`, `0–9`, and hyphens between segments.
::

::param-field
+++
name = "site.title"
type = "string | Record<locale, string>"
required = true
+++
Title for the header and browser tab. Use a string or a table keyed by BCP 47 locale.
::

::param-field
+++
name = "site.description"
type = "string | Record<locale, string>"
+++
Meta description for pages without their own description.
::

::param-field
+++
name = "site.preset"
type = "string"
+++
Default preset for all pages. To opt in selectively, set `preset = "docs"` on a collection or `layout = "docs"` on a page instead.
::

::param-field
+++
name = "site.social"
type = "Array<{ label?: Localized, icon?: string, href: string }>"
default = "[]"
+++
Social and external profile links rendered in the header, mobile menu, and footer. Icons are inferred from the URL host when `icon` is omitted.
::

::param-field
+++
name = "i18n"
type = "{ default?: string, locales?: string[], fallback?: Record<string, string> }"
default = '{ default = "en", locales = ["en"] }'
+++
Supported locales, default locale, and fallback chains. The default locale has no URL prefix. Single-locale sites can place pages directly in `content/` (`content/index.md`) instead of `content/<locale>/`.
::

::param-field
+++
name = "nav"
type = "Array<{ to: string, label?: Localized }>"
default = "[]"
+++
Header links. Omit `label` to use a collection’s localized title.
::

::param-field
+++
name = "repo"
type = "{ url: string, branch?: string, dir?: string }"
+++
Repository for edit links and relative paths outside the collection. The branch defaults to `main`.
::

::param-field
+++
name = "theme"
type = "{ accent?: string, accent_dark?: string, scheme?: 'auto' | 'light' | 'dark', grain?: boolean, css?: string, brand?: string, fonts?: { display?: string, sans?: string, mono?: string } }"
default = '{ scheme = "auto", grain = true }'
+++
Color scheme, light/dark accents, paper grain toggle, font stacks, optional brand layer package (`brand`, loaded into `@layer prophecy.brand`), and optional user stylesheet path (`css`, loaded into `@layer prophecy.user`).
::

::param-field
+++
name = "head"
type = "Array<{ tag: 'link' | 'meta' | 'script', attrs?: Record<string, string | boolean>, content?: string }>"
default = "[]"
+++
Custom `<link>`, `<meta>`, or `<script>` tags injected into `<head>` on every page (`[[head]]`).
::

::param-field
+++
name = "banner"
type = "{ id: string, text: Localized, to?: string, tone?: 'info' | 'accent' | 'warning', dismissible?: boolean }"
+++
Site-wide announcement bar (`[banner]`) with optional link target and `localStorage`-persisted dismissal keyed by `id`.
::

::param-field
+++
name = "vars"
type = "Record<string, string | number | boolean>"
default = "{}"
+++
Template variables substituted across Markdown prose via `{{key}}` (escape with `\{{key}}` to render literally). Fenced code blocks stay skipped by default; add a standalone `vars` token to the opening fence (for example ` ```json [package.json] vars `) to opt in.
::

::param-field
+++
name = "plugins"
type = "string[]"
default = "[]"
+++
Optional Prophecy plugin packages or local modules that contribute Comark components, Comark plugins, and build-time page data loaders.
::

::param-field
+++
name = "versions"
type = "Array<{ label: Localized, url?: string, current?: boolean }>"
default = "[]"
+++
Header version menu. Only one entry can set `current = true`.
::

::param-field
+++
name = "build"
type = "{ adapter?: 'static' | 'vercel' | 'node' | 'auto', out?: string }"
default = '{ adapter = "static", out = "build" }'
+++
SvelteKit adapter and output directory relative to the site root.
::

## Docs collection options (`content/<id>.toml`)

| Field          | Type                                         | Default         | Description                                                                                            |
| -------------- | -------------------------------------------- | --------------- | ------------------------------------------------------------------------------------------------------ |
| `preset`       | `"docs"`{.ts-type}                           | —               | Use the documentation layout.                                                                          |
| `title`        | `Localized`{.ts-type}                        | Humanized ID    | Label in navigation and breadcrumbs.                                                                   |
| `source`       | `string`{.ts-type}                           | —               | Content path relative to the site root.                                                                |
| `order`        | `Record<string, string[]>`{.ts-type}         | —               | Entry order per folder (`"."` for the root). Supports `"---Label---"` and `"------"` sidebar dividers. |
| `groups`       | `Record<string, DocsGroupOptions>`{.ts-type} | `{}`            | Sidebar folder group options (`title`, `collapsed`, `badge`) under `[groups.<path>]`.                  |
| `toc`          | `boolean \| { depth: 1..5 }`{.ts-type}       | `{ depth = 3 }` | Show the contents list or limit its depth. The default includes `h2` through `h4`.                     |
| `edit_link`    | `boolean`{.ts-type}                          | `true`          | Show edit links when `[repo]` is set (supports GitHub, GitLab, Codeberg, Bitbucket).                   |
| `pagination`   | `boolean`{.ts-type}                          | `true`          | Link adjacent pages in depth-first order.                                                              |
| `breadcrumbs`  | `boolean`{.ts-type}                          | `true`          | Show the path above the page title.                                                                    |
| `search`       | `boolean`{.ts-type}                          | `true`          | Index this collection for each locale.                                                                 |
| `last_updated` | `boolean`{.ts-type}                          | `false`         | Show last-updated dates from frontmatter `updated` or batched Git history.                             |
| `ai_actions`   | `boolean`{.ts-type}                          | `true`          | Show the Copy Markdown, View Markdown, Open in Claude, and Open in ChatGPT page menu.                  |
| `image_zoom`   | `boolean`{.ts-type}                          | `true`          | Enable click-to-zoom lightbox on prose images (`ProseImg`).                                            |

## Entry frontmatter keys

| Key             | Type                                      | Description                                                                  |
| --------------- | ----------------------------------------- | ---------------------------------------------------------------------------- |
| `title`         | `string`{.ts-type}                        | Page heading and `<title>` override (falls back to leading `# H1`)           |
| `description`   | `string`{.ts-type}                        | Subtitle lead and meta description (falls back to intro paragraph)           |
| `nav_title`     | `string`{.ts-type}                        | Shorter label used in sidebar navigation and prev/next links                 |
| `badge`         | `string`{.ts-type}                        | Short sidebar label, also shown above the title when there is no breadcrumb  |
| `cover`         | `string`{.ts-type}                        | Decorative title image, e.g. `"/outpost.webp"` from `static/`                |
| `layout`        | `"docs" \| "landing" \| "page"`{.ts-type} | Selects `DocsLayout`, `LandingLayout`, or standalone full-width `PageLayout` |
| `draft`         | `boolean`{.ts-type}                       | Excludes the page from production builds when `true`                         |
| `noindex`       | `boolean`{.ts-type}                       | Emits `<meta name="robots" content="noindex">` and omits from sitemap        |
| `updated`       | `Date`{.ts-type}                          | Explicit last-updated timestamp (overrides Git `last_updated` lookup)        |
| `toc`           | `boolean \| { depth: 1..5 }`{.ts-type}    | Overrides the collection table-of-contents setting for this page             |
| `collapsed`     | `boolean`{.ts-type}                       | Collapses a folder section by default in sidebar navigation                  |
| `prev` / `next` | `string \| false`{.ts-type}               | Overrides or hides individual prev/next pagination links                     |
| `edit_link`     | `boolean`{.ts-type}                       | Set `false` to hide the edit link on a specific page                         |

## CLI commands and flags

Every command accepts an optional positional `[dir]` (default `"."`) and `-c, --config <path>` (default `"prophecy.toml"`).

| Command            | Flags                                         | Purpose                                                                                          |
| ------------------ | --------------------------------------------- | ------------------------------------------------------------------------------------------------ |
| `prophecy init`    | `--title <title>`, `--force`                  | Scaffold a minimal zero-TS Prophecy site (`prophecy.toml`, `content/index.md`, `package.json`).  |
| `prophecy dev`     | `-p, --port` (`4179`), `--host`, `-o, --open` | Serve the site locally with live reload.                                                         |
| `prophecy build`   | `--out <dir>`                                 | Validate and build static or adapter output.                                                     |
| `prophecy preview` | `-p, --port` (`4179`), `--host`, `-o, --open` | Serve the built output locally.                                                                  |
| `prophecy sync`    | `-c, --config`                                | Sync the generated SvelteKit shell and virtual type definitions.                                 |
| `prophecy check`   | `--coverage`, `--strict`, `--drafts`          | Validate spec, order, i18n, strings, internal links & `#anchors`, assets, MDC tags, and Mermaid. |

```bash
# Validate everything strictly and print per-locale translation coverage
prophecy check sites/docs --coverage --strict

# Build static HTML and lazy per-locale search chunks
prophecy build sites/docs --out build
```

Explore every built-in Comark component and its props on the [Components Reference](./components.md) page.

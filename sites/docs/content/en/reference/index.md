+++
title = "Spec & CLI Reference"
nav_title = "Spec & CLI"
description = "Complete configuration reference for prophecy.toml, docs collections, frontmatter keys, and the prophecy CLI."
badge = "Reference"
+++

# Spec & CLI Reference

Prophecy validates `prophecy.toml` and every `content/<id>.toml` collection file against strict Zod schemas before any build starts.

## Site spec (`prophecy.toml`)

::param-field
+++
name = "prophecy"
type = "1"
required = true
+++
Spec format version. Must be `1` for this release of `@ekesti/prophecy`.
::

::param-field
+++
name = "site.id"
type = "string"
required = true
+++
Lowercase identifier (`a-z`, `0-9`, and inner hyphens) uniquely identifying the site within a workspace.
::

::param-field
+++
name = "site.title"
type = "string | Record<locale, string>"
required = true
+++
Site title rendered in the docs header and `<title>` tags. Accepts either a plain string or a localized table keyed by BCP 47 locale.
::

::param-field
+++
name = "site.description"
type = "string | Record<locale, string>"
+++
Default `<meta name="description">` fallback when a page omits its own description.
::

::param-field
+++
name = "site.preset"
type = "string"
+++
Site-wide preset (such as `"docs"`). Can be omitted when individual collections set `preset = "docs"` or entries set `layout = "docs"`.
::

::param-field
+++
name = "i18n"
type = "{ default?: string, locales?: string[], fallback?: Record<string, string> }"
default = '{ default = "en", locales = ["en"] }'
+++
Canonical BCP 47 locale list, default locale (served unprefixed), and optional fallback hops.
::

::param-field
+++
name = "nav"
type = "Array<{ to: string, label?: Localized }>"
default = "[]"
+++
Top header navigation links. Internal links targeting a collection inherit its localized title automatically when `label` is omitted.
::

::param-field
+++
name = "repo"
type = "{ url: string, branch?: string, dir?: string }"
+++
Source repository metadata powering "Edit this page" links and rewriting relative links that escape a collection root into repository blob URLs.
::

::param-field
+++
name = "theme"
type = "{ accent?: string, scheme?: 'auto' | 'light' | 'dark' }"
default = '{ scheme = "auto" }'
+++
Color scheme and optional `--p-user-accent` CSS accent override injected before first paint to prevent theme flash.
::

::param-field
+++
name = "versions"
type = "Array<{ label: Localized, url?: string, current?: boolean }>"
default = "[]"
+++
Version badge and dropdown entries displayed in the docs header. At most one entry may set `current = true`.
::

::param-field
+++
name = "build"
type = "{ adapter?: 'static' | 'vercel' | 'node' | 'auto', out?: string }"
default = '{ adapter = "static", out = "build" }'
+++
SvelteKit adapter selection and static output directory relative to the site root.
::

## Docs collection options (`content/<id>.toml`)

| Field         | Type                         | Default         | Description                                                         |
| ------------- | ---------------------------- | --------------- | ------------------------------------------------------------------- |
| `preset`      | `"docs"`                     | —               | Enables the documentation preset for entries in this collection     |
| `title`       | `Localized`                  | Humanized ID    | Localized collection label shown in tabs, nav, and breadcrumbs      |
| `source`      | `string`                     | —               | Optional external content mount relative to the site root           |
| `order`       | `Record<string, string[]>`   | `{}`            | Explicit entry ordering per folder (`"."` for collection root)      |
| `toc`         | `boolean \| { depth: 1..5 }` | `{ depth = 3 }` | Controls right-rail and inline table of contents depth (`h2`..`h4`) |
| `edit_link`   | `boolean`                    | `true`          | Shows the "Edit this page" link when `[repo]` is configured         |
| `pagination`  | `boolean`                    | `true`          | Renders previous/next page links in DFS tree order                  |
| `breadcrumbs` | `boolean`                    | `true`          | Renders hierarchical breadcrumb links above the page title          |
| `search`      | `boolean`                    | `true`          | Includes the collection in the lazy per-locale search index         |

## Entry frontmatter keys

| Key             | Type              | Description                                                           |
| --------------- | ----------------- | --------------------------------------------------------------------- |
| `title`         | `string`          | Page heading and `<title>` override (falls back to leading `# H1`)    |
| `description`   | `string`          | Subtitle lead and meta description (falls back to intro paragraph)    |
| `nav_title`     | `string`          | Shorter label used in sidebar navigation and prev/next links          |
| `badge`         | `string`          | Short archival pill displayed next to the page title and sidebar item |
| `layout`        | `"docs"`          | Opts a standalone page outside a docs collection into `DocsLayout`    |
| `draft`         | `boolean`         | Excludes the page from production builds when `true`                  |
| `prev` / `next` | `string \| false` | Overrides or hides individual prev/next pagination links              |
| `edit_link`     | `boolean`         | Set `false` to hide the edit link on a specific page                  |

## CLI commands and flags

Every command accepts an optional positional `[dir]` (default `"."`) and `-c, --config <path>` (default `"prophecy.toml"`).

| Command                  | Flags                                         | Purpose                                                                 |
| ------------------------ | --------------------------------------------- | ----------------------------------------------------------------------- |
| `prophecy dev [dir]`     | `-p, --port` (`4179`), `--host`, `-o, --open` | Serve the site locally with live reload                                 |
| `prophecy build [dir]`   | `--out <dir>`                                 | Validate and build static or adapter output                             |
| `prophecy preview [dir]` | `-p, --port` (`4179`), `--host`, `-o, --open` | Serve the built output locally                                          |
| `prophecy sync [dir]`    | `-c, --config`                                | Sync the generated SvelteKit shell and virtual type definitions         |
| `prophecy check [dir]`   | `--coverage`, `--strict`, `--drafts`          | Validate spec, order, identity, strings, data refs, and Markdown bodies |

```bash
# Validate everything strictly and print per-locale translation coverage
prophecy check sites/docs --coverage --strict

# Build static HTML and lazy per-locale search chunks
prophecy build sites/docs --out build
```

Explore every built-in Comark component and its props on the [Components Reference](./components.md) page.

+++
cover = "/vault.webp"
title = "Collections, Navigation & i18n"
nav_title = "Structure & i18n"
description = "Organize collections, pick between docs, landing, and page layouts, configure sidebar groups and dividers, manage _ infrastructure, and scale to multilingual BCP 47 i18n."
badge = "Structure"
+++

# Collections, Navigation & i18n

Prophecy models your documentation as typed **collections** discovered from `content/` and resolved into a deterministic navigation tree. Single-locale sites start flat with zero locale folders; multilingual sites layer canonical BCP 47 locales, fallback chains, and statically checked UI strings on top without changing a single URL slug.

```blueprint
title "Content Scan, Route Tree & Locale Fallback Pipeline"

row gap=2 align=center {
  group scan "1. Scan Content" badge="FS" {
    col gap=1 align=stretch {
      toml: box "content/*.toml" color=blue detail="Auto-discovered collection specs & [order] rules"
      pages: box "content/**/*.md" color=cyan detail="Flat single-locale or content/<locale>/ trees"
      infra: box "_data / _strings" color=magenta detail="Ignored as routes; loaded as typed site data"
    }
  }
  group tree "2. Build Tree" badge="NAV" {
    col gap=1 align=stretch {
      order: box "Order & Groups" accent detail="[order] lists, ---Dividers---, numeric prefixes, and [groups]"
      redir: box "Folder Redirects" color=yellow detail="Indexless folders redirect to first clickable descendant"
    }
  }
  group i18n "3. Resolve Locale" badge="BCP 47" {
    auto dir=tb gap=1 {
      exact: box "Exact Locale" color=green detail="Serves native translation at /<locale>/<slug>"
      chain: box "Fallback Chain" color=yellow detail="Walks [locale, ...fallback hops, default] + banner"
      exact -> chain "if missing" style=dashed
    }
  }
}

scan.toml -> tree.order "options"
scan.pages -> tree.order "entries"
tree.order -> tree.redir "prune"
tree.order -> i18n.exact "lookup"
scan.infra -> i18n.exact "strings"
```

## Auto-discovered collections (`<name>.toml`)

Any TOML file placed at `content/<id>.toml` automatically registers a collection whose URL prefix matches `<id>` (for example `content/guides.toml` mounts `/guides/*`). You can also mount an external directory from elsewhere in a monorepo by setting `source = "../../packages/cli/docs"`.

```toml [content/guides.toml]
#:schema ../../../packages/prophecy/schema/collection.schema.json
preset = "docs"
title = "Guides"
toc = { depth = 3 }
edit_link = true
pagination = true
breadcrumbs = true
search = true
last_updated = true
ai_actions = true
image_zoom = true

[order]
"." = [
  "---Fundamentals---",
  "authoring",
  "structure",
  "---Customization & Production---",
  "theming",
  "plugins",
  "seo-and-ai",
]

[groups.advanced]
title = "Advanced Topics"
collapsed = true
badge = "v0.2"
```

Setting `preset = "docs"` validates the collection strictly against `docs_collection_schema` and enables the three-column docs layout, breadcrumbs, sidebar tree, prev/next pagination, table of contents, search indexing, and Page AI Actions.

## Page layouts (`docs`, `landing`, `page`)

Every entry renders in one of three built-in layouts controlled by `layout` in frontmatter (or inherited from `preset = "docs"`):

| Layout    | Frame width     | Chrome included                                                                | Best used for                                              |
| --------- | --------------- | ------------------------------------------------------------------------------ | ---------------------------------------------------------- |
| `docs`    | `52rem` reading | Left floating sidebar, right ToC rail, breadcrumbs, pagination, AI actions     | Guides, API docs, tutorials, and reference pages           |
| `landing` | `76rem` wide    | Full-width editorial stack (`::hero`, `::chapter`, `::directory`, `::feature`) | Product homepages, overviews, and feature showcases        |
| `page`    | `76rem` wide    | Standalone `.p-prose` article without sidebar or poster hero gaps              | Changelogs, benchmarks, architecture essays, legal notices |

When navigating between a `landing` page and a `docs` page, Prophecy smoothly eases the sheet frame width (`--p-frame-a`) while keeping text from rewrapping mid-transition.

## Sidebar ordering, dividers, and `[groups]`

Entries inside every folder follow a deterministic three-tier sort order:

1. **Explicit `[order]` entries** — names listed in `[order]` for that folder (`"."` for the collection root, or `"advanced"` for a subfolder).
2. **Numeric filename prefixes** — prefixes such as `01-quickstart.md` or `02-config.md` sort numerically and are stripped from public URL slugs automatically (`/guides/quickstart`).
3. **Alphabetical order** — remaining entries sort lexicographically by slug segment.

### Visual sidebar dividers

Insert visual section headers or hairline rules directly inside any `[order]` array using `"---Label---"` or `"------"`:

```toml [content/guides.toml]
[order]
"." = [
  "---Fundamentals---",
  "authoring",
  "structure",
  "------",
  "theming",
  "plugins",
  "seo-and-ai",
]
```

### Collapsible folder groups (`[groups.<path>]`)

Customize any subfolder node in the sidebar under `[groups.<relative-path>]` with a custom localized `title`, `collapsed = true`, and an optional `badge`.

::callout
+++
type = "info"
title = "Index pages and automatic folder redirects"
+++
A folder's `index.md` or `README.md` acts as its landing page. If a collection or subfolder omits both, Prophecy automatically prerenders a redirect to the first clickable descendant in the navigation tree so clicking any section link never hits a 404.
::

## Universal `_` infrastructure

Every file or directory starting with `_` (or `.`) under `content/` is **excluded from URL routing** and reserved for structured site infrastructure:

::file-tree
+++
title = "content/"
highlight = ["content/_data/", "content/_strings.toml", "content/_partials/", "content/_theme.css", "content/_assets/"]
entries = [
{ name = "_data/", comment = "Typed TOML data tables (loaded via defineData)" },
{ name = "_strings.toml", comment = "UI chrome overrides (checked for unused keys & placeholders)" },
{ name = "_partials/", comment = "Reusable Markdown fragments for ::include" },
{ name = "_theme.css", comment = "Site stylesheet auto-loaded into @layer prophecy.user" },
{ name = "_assets/", comment = "Shared images/PDFs served at /_assets/* across locales" },
{ name = "guides.toml", comment = "Collection configuration" },
{ name = "index.md", comment = "Routable home page" },
]
+++
::

In multi-locale sites, `_data/` and `_strings.toml` can also be placed inside `content/<locale>/` so data tables and UI strings resolve through the exact same locale fallback chain as Markdown pages.

## Multi-locale i18n and fallback chains

When your site needs multiple languages, add `[i18n]` to `prophecy.toml` using canonical BCP 47 language tags and move Markdown files into `content/<locale>/`:

```toml [prophecy.toml]
[i18n]
default = "en"
locales = ["en", "zh-Hans", "zh-Hant", "ja"]

[i18n.fallback]
zh-Hant = "zh-Hans"
```

- **Unprefixed default locale** — Default-locale pages live at `/guides/authoring`.
- **Prefixed secondary locales** — Secondary locales live at `/zh-Hans/guides/authoring` and `/zh-Hant/guides/authoring`.
- **Strict cross-locale identity** — Every translated file must use the exact same relative path and filename as its counterpart in `content/<default>/`.
- **Deterministic fallback chain** — Missing translations walk `[locale, ...fallback hops, default]` (for example `zh-Hant → zh-Hans → en`). Prophecy renders the fallback content at the localized URL, displays a localized untranslated notice banner linking to the original page, sets `<link rel="canonical">` to the original URL, and adds `noindex, follow` (controlled by `[seo].noindex_fallback`).
- **Footer locale switcher** — When `locales.length > 1`, Prophecy automatically renders an upward-opening `LocaleSwitcher` inside the site footer (and inside the mobile menu), keeping the desktop top header uncluttered.

### Translating UI chrome with `_strings.toml`

Override any built-in UI string per locale inside `content/<locale>/_strings.toml` under `[docs.*]` namespaces (for example `[docs.search]`, `[docs.page]`, `[docs.nav]`, `[docs.toc]`, `[docs.callout]`, `[docs.footer]`):

```toml [content/zh-Hans/_strings.toml]
[docs.search]
button = "搜索"
placeholder = "搜索文档…"
noResults = "未找到与“{query}”相关的结果"

[docs.page]
untranslated = "此页面尚未翻译为当前语言。"
viewOriginal = "查看原文"
```

### Checking translation coverage

Run `prophecy check --coverage --strict` to report per-locale page, `_data`, and `_strings.toml` translation percentages while statically validating placeholder parity (`{query}`, `{count}`, `{date}`):

```bash
prophecy check --coverage --strict
```

| Check dimension  | Source                           | Enforced by `--strict`                                               |
| ---------------- | -------------------------------- | -------------------------------------------------------------------- |
| Page identity    | `content/<locale>/**/*.md`       | Matching canonical keys, valid TOML frontmatter, valid Comark bodies |
| Data tables      | `content/<locale>/_data/*.toml`  | Schema integrity and fallback coverage                               |
| UI chrome        | `content/<locale>/_strings.toml` | Zero placeholder mismatches and zero unused keys                     |
| Collection order | `content/<id>.toml` `[order]`    | No missing entries, duplicates, or filename prefix contradictions    |

## Multi-version switcher (`[[versions]]`)

Publish links to archived or upcoming documentation releases in the top bar by declaring `[[versions]]` in `prophecy.toml`. Mark exactly one entry with `current = true`:

```toml [prophecy.toml]
[[versions]]
label = "v0.2"
current = true

[[versions]]
label = "v0.1"
url = "https://v01.docs.example.com"
```

Next, learn how to customize colors, typography, brand packages, and the 8-layer CSS cascade in [Theming, Brand Layers & CSS Cascade](./theming.md).

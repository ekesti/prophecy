+++
cover = "/vault.webp"
title = "Search, SEO & AI Endpoints"
nav_title = "Search, SEO & AI"
description = "Understand Prophecy's typo-tolerant inverted search index, structured SEO and JSON-LD head tags, generated discovery files, and AI-native Markdown negotiation."
badge = "Production"
+++

# Search, SEO & AI Endpoints

Prophecy treats **human readers, search crawlers, and AI coding agents** as first-class consumers of the same Markdown source. Every docs build automatically emits a per-locale inverted search index, complete social and JSON-LD metadata, XML sitemaps, `llms.txt` discovery indexes, and clean per-page Markdown twins.

## Built-in typo-tolerant search

Docs collections are indexed at build time into compact per-locale **v2 inverted index** chunks (`virtual:prophecy/search/<locale>`) that load lazily the first time a reader opens search — adding zero bytes to initial page load.

- **Keyboard-first UX** — open search from anywhere with :kbd[/] or :kbd[⌘] :kbd[K] (`Ctrl+K` on Linux/Windows), step through results with :kbd[↑] / :kbd[↓], jump with :kbd[Enter], and close with :kbd[Esc].
- **Smart tokenization** — indexes page titles, descriptions, breadcrumbs, section headings (`h2`–`h4`), body copy, and deduplicated **code symbols** (camelCase split, CLI flags like `--strict`, dotted keys like `seo.markdown`, with noisy language keywords stripped).
- **CJK + typo tolerance** — indexes CJK single characters and bigrams for instant Chinese/Japanese/Korean lookup, and applies bounded **Damerau-Levenshtein** matching (1 edit for 3–5 character terms, up to 2 edits for 6+ character terms, treating adjacent character transpositions as 1 edit).
- **Collection filter pills** — when a site has multiple searchable collections (such as **Guides** and **Reference**), the search dialog automatically renders collection filter pills at the top of the modal.

To exclude a specific collection from search, set `search = false` in `content/<id>.toml`.

## Structured SEO metadata & JSON-LD

Every rendered page receives a complete `<head>` payload computed by `build_page_seo` with zero manual template wiring:

- **Canonical & `hreflang`** — emits `<link rel="canonical">` and, on multilingual sites, `<link rel="alternate" hreflang="...">` for every real non-draft, non-`noindex` translation plus `x-default`. Fallback pages point their canonical URL at the original translation and add `noindex, follow` when `seo.noindex_fallback = true`.
- **Open Graph & Twitter cards** — populates `og:title`, `og:description`, `og:type` (`article` for docs/dated posts, `website` otherwise), `og:locale` (normalized from BCP 47), `og:image` (resolved from `image` → `cover` → `[site].image`), and `twitter:card` (`summary_large_image` when an image is present).
- **JSON-LD `@graph`** — emits a structured Schema.org graph combining `WebSite`, `TechArticle` (for docs entries) / `Article` / `WebPage`, `BreadcrumbList`, and `SoftwareSourceCode` (when `[repo]` is set), escaped safely against script injection.
- **Single-sourced `<meta name="color-scheme">`** — derived directly from `[theme].scheme` (`light dark`, `light`, or `dark`) with no duplicate meta tags.
- **Safe custom `[[head]]` tags** — inject custom `<link>`, `<meta>`, or `<script>` tags globally from `prophecy.toml` (or brand layers). Prophecy enforces strict attribute validation: void tags (`link`, `meta`) forbid `content`, and inline `on*` event handler attributes are rejected at schema validation time.

::callout
+++
type = "important"
title = "Set [site].origin for production deployments"
+++
Add `origin = "https://docs.example.com"` under `[site]` in `prophecy.toml` before deploying to production. Setting `origin` unlocks absolute canonical URLs, `sitemap.xml`, the `Sitemap:` directive in `robots.txt`, absolute URLs in `llms.txt` / Open Graph tags, and optional `feed.xml` RSS generation.
::

## Generated discovery & AI endpoints

Configure `[seo]` in `prophecy.toml` to enable or disable each generated route:

```toml [prophecy.toml]
[site]
origin = "https://docs.example.com"

[seo]
sitemap = true # /sitemap.xml with hreflang alternates
robots = true # /robots.txt allowing crawlers + Sitemap: URL
llms = true # /llms.txt and /llms-full.txt
markdown = true # Per-page .md mirrors + Accept: text/markdown
json_ld = true # Schema.org JSON-LD @graph
noindex_fallback = true # Prevent duplicate indexing of untranslated fallbacks
rss = false # Set true to emit /feed.xml for dated entries
```

| Endpoint         | Requirement                      | What Prophecy emits                                                                       |
| ---------------- | -------------------------------- | ----------------------------------------------------------------------------------------- |
| `/sitemap.xml`   | `site.origin` + `seo.sitemap`    | All public, non-draft, non-`noindex` entries with `<lastmod>` and `xhtml:link` alternates |
| `/robots.txt`    | `seo.robots`                     | `User-agent: *` / `Allow: /` plus `Sitemap:` when `origin` and `sitemap` are set          |
| `/feed.xml`      | `site.origin` + `seo.rss = true` | RSS 2.0 feed of dated public default-locale entries, newest first                         |
| `/llms.txt`      | `seo.llms`                       | [llmstxt.org](https://llmstxt.org/) index grouped by collection, linking to `.md` twins   |
| `/llms-full.txt` | `seo.llms`                       | Concatenated clean Markdown corpus of all public default-locale entries                   |
| `/<slug>.md`     | `seo.markdown`                   | Preprocessed standalone `text/markdown` mirror (`/index.md` for root)                     |

All generated Markdown mirrors and `llms-full.txt` automatically strip TOML frontmatter, expand `[vars]`, inline `::include` partials and `<<<` snippets, and prepend a clean `# Title`, `> Description`, and `Source: <url>` header so LLMs receive faithful, ready-to-read context.

## Browser HTML vs AI `Accept: text/markdown` negotiation

Every public page advertises its Markdown twin via `<link rel="alternate" type="text/markdown" href="...">`. On server-rendered adapters (`node`, `vercel`, or custom SSR adapters), Prophecy's built-in server handle inspects incoming HTTP `Accept` headers on **every page URL**:

```blueprint
title "Dual-Audience Serving: Browsers vs AI Agents"

sequence {
  browser: participant "Browser" color=blue detail="Standard user agent requesting text/html"
  agent: participant "AI Agent / CLI" color=magenta detail="Coding agent sending Accept: text/markdown"
  handle: participant "Prophecy Handle" color=accent detail="negotiate_markdown_response + Vary: Accept"
  kit: participant "SvelteKit HTML" color=green detail="Prerendered or SSR HTML page with hydrated shell"
  md: participant "Markdown Store" color=cyan detail="Preprocessed in-memory markdownPages map (zero disk I/O)"

  browser -> handle "GET /guides/authoring (Accept: text/html)"
  handle -> kit "render HTML page"
  kit -> browser "200 text/html + Vary: Accept" style=dashed

  agent -> handle "GET /guides/authoring (Accept: text/markdown)"
  alt "seo.markdown = true" {
    handle -> md "lookup en:guides/authoring"
    md -> handle "preprocessed Markdown" style=dashed
    handle -> agent "200 text/markdown; charset=utf-8 + Vary: Accept" style=dashed
  } else "Static host fallback" {
    agent -> md "GET /guides/authoring.md"
    md -> agent "200 text/markdown (static file)" style=dashed
  }
}
```

- Responses on negotiable routes always carry **`Vary: Accept`** so CDNs and reverse proxies cache HTML and Markdown variants separately without cross-pollination.
- On purely static hosts (`adapter = "static"`), agents can follow `<link rel="alternate" type="text/markdown">` or `/llms.txt` directly to the prerendered `/<slug>.md` static files.

## Page AI Actions & batched Git `last_updated`

Every docs page header includes a built-in **Page AI Actions** control (disable per collection with `ai_actions = false` in `content/<id>.toml`):

- **Copy Markdown** — fetches the page's clean `.md` twin from the same origin and copies it straight to the clipboard.
- **View Markdown** — opens the `.md` endpoint in a new tab.
- **Open in Claude / Open in ChatGPT** — launches a pre-filled prompt pointing directly at the page's canonical `.md` URL.

To display accurate page modification dates in the page footer and sitemap `<lastmod>`, enable `last_updated = true` on a docs collection. Prophecy runs a **single batched `git log` command** across all content directories (falling back gracefully when Git is unavailable or files are untracked), and individual pages can override the date explicitly with `updated = 2026-04-01` in frontmatter.

Ready to inspect every single TOML option, CLI flag, built-in component, or Blueprint directive? Continue to the [Configuration & CLI Reference](../reference/index.md).

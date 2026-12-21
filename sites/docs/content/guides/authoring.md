+++
cover = "/vault.webp"
title = "Authoring & Comark"
nav_title = "Authoring & Comark"
description = "Master TOML frontmatter, Comark MDC inline and block syntax, Limn code annotations, includes, [vars], ProseImg, and Blueprint diagrams."
badge = "Comark"
+++

# Authoring & Comark

Every Markdown document in Prophecy is parsed by [Comark](https://comark.dev/) with `comark-toml` and `autoClose: false`. That combination gives technical writers typed **TOML frontmatter** (`+++`), structured **TOML block props** on any MDC component, build-time **Limn** syntax highlighting, reusable includes and code snippets, template variables, and interactive **Blueprint** schematics — all verified strictly by `prophecy check`.

```blueprint
title "Comark Authoring & Compilation Pipeline"

row gap=2 align=center {
  raw: box "Markdown Source" color=blue detail="TOML +++ frontmatter, ::include, <<< snippets, and {{vars}}"
  pre: box "Preprocessor" color=cyan detail="Expands includes, extracts snippet regions, and interpolates [vars]"
  ast: box "Comark + TOML" accent detail="Parses MDC components, GFM tables/alerts, footnotes, emoji, and heading IDs"
  col gap=1.2 align=stretch {
    hl: box "Limn + Diagrams" color=yellow detail="Build-time dual-theme tokens, Blueprint SVG, and Mermaid SVG"
    links: box "Links & Assets" color=green detail="Rewrites .md links, resolves co-located images, and builds ToC"
  }
}

raw -> pre "preprocess"
pre -> ast "parseMarkdown"
ast -> hl "transform"
ast -> links "resolve"
```

## TOML frontmatter (`+++`)

Open every Markdown file with a `+++` TOML frontmatter block. Prophecy validates standard keys against `frontmatter_schema` (and preserves any extra custom keys for plugins or custom routes):

::param-field
+++
name = "title"
type = "string"
+++
Page title rendered in the docs header, `<title>`, Open Graph tags, and JSON-LD. Falls back to a leading `# H1` heading when omitted.
::

::param-field
+++
name = "nav_title"
type = "string"
+++
Optional shorter label used in sidebar navigation trees and previous/next pagination links without shortening the page `<h1>`.
::

::param-field
+++
name = "description"
type = "string"
+++
Lead subtitle shown under the title and emitted in `<meta name="description">`, `llms.txt`, and social cards.
::

::param-field
+++
name = "badge"
type = "string"
+++
Compact sidebar status badge (also shown above the page heading when no breadcrumb trail is rendered).
::

::param-field
+++
name = "cover"
type = "string"
+++
Decorative header illustration path (for example `"/vault.webp"` from `static/` or a co-located relative image). Also serves as the fallback social share image when `image` is unset.
::

::param-field
+++
name = "layout"
type = "'docs' | 'landing' | 'page'"
+++
Overrides the active layout for this entry: three-column `DocsLayout`, wide editorial `LandingLayout`, or standalone full-width `PageLayout`.
::

::param-field
+++
name = "toc"
type = "boolean | { depth: 1 | 2 | 3 | 4 | 5 }"
+++
Overrides the collection's Table of Contents behavior for a single page. Set `toc = false` to hide the ToC rail or `toc = { depth = 2 }` to show only `h2`–`h3`.
::

::param-field
+++
name = "draft / noindex"
type = "boolean"
default = "false"
+++
`draft = true` excludes the page from production builds unless `--drafts` or `prophecy.config.ts` `drafts: true` is set. `noindex = true` emits `noindex, follow` and omits the page from `sitemap.xml`, `llms.txt`, and `.md` mirrors.
::

::param-field
+++
name = "date / updated / author / image"
type = "Date | string"
+++
Publishing metadata. `updated` accepts a TOML date (`2026-04-01`) and overrides automatic Git `last_updated` timestamps; `date` enables RSS 2.0 `pubDate` entries when `seo.rss = true`.
::

::param-field
+++
name = "collapsed / prev / next / edit_link"
type = "boolean | string | false"
+++
Navigation and chrome overrides: collapse a folder index by default, override or hide prev/next links (`prev = false` or `next = "/guides/structure"`), or hide the repository edit link on a single page.
::

> [!NOTE]
> Sidebar ordering is declared centrally in `content/<collection>.toml` under `[order]` (or via numeric filename prefixes like `01-intro.md`) rather than in page frontmatter. See [Collections, Navigation & i18n](./structure.md) for ordering and folder redirects.

## Comark MDC: inline and block components

Comark MDC lets you embed Svelte components directly inside Markdown without JSX or MDX compilation overhead.

### Inline components (`:name[slot]{props}`)

Use single-colon syntax for inline primitives inside prose — such as :badge[Comark 0.10]{variant="accent"}, :badge[Typed TOML]{variant="tip"}, :hl[highlighted metrics]{color="green"}, and tactile keycaps like :kbd[/] or :kbd[⌘] :kbd[K]:

```md
Press :kbd[/] or :kbd[⌘] :kbd[K] to search :badge[Zero JS]{variant="tip"} docs.
Highlight key phrases with :hl[accent marks]{color="accent"} inline.
```

### Block components (`::name` and `:::container`)

Use `::name` for single block components and `:::name` (nesting `::child` blocks inside) for containers such as `:::tabs`, `:::steps`, `:::cards`, and `:::accordion`. Pass scalar props inline in `{key="value"}` braces, or open a `+++` TOML block immediately below the component opener for arrays, booleans, numbers, and nested tables:

:::tabs{group="mdc-props" label="MDC prop styles"}
::tab{label="TOML block props" value="toml" badge="Recommended"}
Use `+++` blocks whenever a component takes structured data or multi-line values:

```md
::callout
+++
type = "tip"
title = "Typed TOML props"
+++
Nested arrays, booleans, and tables stay readable without escaping JSON.
::
```

::

::tab{label="Inline attributes" value="inline"}
Use `{key="value"}` braces for concise scalar props:

```md
::card{title="Built-in Components" href="/reference/components" badge="13+"}
::
```

::
:::

Because Prophecy parses Markdown with `autoClose: false`, unclosed component fences or malformed `+++` blocks fail loudly during `prophecy check` instead of silently misrendering.

## Code blocks, Limn highlighting & directives

[Limn](https://github.com/ekesti/limn) tokenizes every fenced code block at build time into semantic CSS classes backed by Prophecy's Cosmofi syntax tokens (`--p-syn-*`). Zero runtime highlighter JavaScript is shipped to the browser.

Fenced code info strings support:

- **`[filename]`** — renders a titled header bar above the code block and sets its tab label inside `::code-group`.
- **`{1,4-6}`** — highlights specific line numbers or ranges.
- **`lines`** (or `showLineNumbers`) — turns on a line-number gutter.
- **`vars`** — opts the block into `[vars]` placeholder interpolation.
- **Trailing comment directives** — `[!code ++]` (diff add), `[!code --]` (diff remove), `[!code focus]` (dims unfocused lines), `[!code error]`, and `[!code warning]` using `//`, `#`, `--`, `/* ... */`, or `<!-- ... -->` comments.
- **Inline TypeScript types** — append `{.ts-type}` after inline code, e.g. `Record<string, boolean>`{.ts-type}.

```ts [src/config.ts] {1,5} lines
import { defineConfig } from '@ekesti/prophecy'

export default defineConfig({
  drafts: false, // [!code --]
  drafts: process.env.PREVIEW === '1', // [!code ++]
  markdown: {
    comarkPlugins: [], // [!code focus]
  },
})
```

Group related files into a tabbed code well with `::code-group`. Each child fence registers its own tab from `[filename]` or its language name:

::code-group

```toml [prophecy.toml]
prophecy = 1

[site]
id = "acme-docs"
title = "Acme"
```

```bash [build.sh]
prophecy check --strict
prophecy build --out build
```

::

## Reusable includes and external code snippets

Before Comark parses a page, Prophecy's preprocessor expands two build-time inclusion primitives with strict path-traversal guards (paths cannot escape the site root):

- **Markdown partials (`::include{src="..."}`)** — inline reusable fragments from `content/_partials/` (or relative `./` / `@/` root-relative paths). Nested includes are supported with automatic cycle detection.
- **External code snippets (`<<< path`)** — pull live source code directly from files inside your site root so code samples never drift. Supports optional `#region`, `{highlights}`, `[Custom Title]`, and language override:

```md
<!-- Inline a shared Markdown partial from content/_partials/prereqs.md -->

::include{src="_partials/prereqs.md"}
::

<!-- Pull a named #region from a real source file with line highlights -->

<<< @/examples/server.ts#handler{2,4-6} [server.ts] ts
```

Inside the target file, delimit named regions with `// #region handler` and `// #endregion` (also works with `#`, `--`, `/* ... */`, and `<!-- ... -->` comments). Leading indentation is automatically dedented.

## Template variables (`[vars]`)

Define site-wide constants under `[vars]` in `prophecy.toml` (strings, numbers, or booleans):

```toml [prophecy.toml]
[vars]
version = "0.2.0"
min_bun = "1.4.2"
```

In Markdown prose, `{{version}}` expands to **{{version}}** at build time (and in generated `.md` mirrors and `llms-full.txt`). To render literal double braces in prose, escape with a leading backslash (`\{{version}}` renders as \{{version}}). Inline code (`` `{{version}}` ``) and fenced code blocks stay untouched unless you opt in with a standalone `vars` token on the opening fence:

```json [package.json] vars
{
  "devDependencies": {
    "@ekesti/prophecy": "^{{version}}"
  }
}
```

## Alerts, footnotes, emoji, and inline ToC

Standard GFM alert blockquotes upgrade automatically into Prophecy's `Callout` component with localized titles (`NOTE`, `TIP`, `IMPORTANT`, `WARNING`, `CAUTION`):

> [!TIP]
> Use standard `> [!TIP]` and `> [!WARNING]` alerts when you want Markdown that renders cleanly on GitHub and Forgejo as well as inside Prophecy. Switch to `::callout` with TOML props when you need a custom title.

Prophecy also enables Comark's built-in **footnotes** (`[^1]`) and **emoji shortcodes** (for example `` `:sparkles:` ``), plus `::inline-toc` when you want an expandable in-body outline on long reference pages:

::inline-toc{depth=2}
::

## Co-located assets and `ProseImg` zoom

Place images (`png`, `jpg`, `webp`, `avif`, `gif`, `svg`, `ico`, `pdf`) either globally in `static/` (referenced as `/outpost.webp`) or **co-located directly beside your Markdown files** (referenced as `./diagram.svg` or `../_assets/hero.webp`). Prophecy serves co-located assets during dev, emits them cleanly into static builds, and validates every reference during `prophecy check`.

Standard Markdown images render through `ProseImg`, which adds lazy loading, an automatic `<figcaption>` whenever an image title is provided, and a zero-dependency native `<dialog>` click-to-zoom lightbox:

```md
![Architecture overview](./diagram.webp 'Click to zoom in a native dialog')
```

To disable zoom on a decorative badge or icon, pass `data-no-zoom` (`![Badge](/badge.svg){data-no-zoom}`), or disable lightbox zoom for an entire collection with `image_zoom = false` in `content/<id>.toml`.

## Live diagrams: Blueprint and Mermaid

Embed interactive, SSR-complete technical schematics directly in fenced ` ```blueprint ` (or ` ```bp `) blocks — with pan/zoom, click-to-pin path tracing, walkthrough steps, layers, and 8 ANSI color themes. Every Blueprint block is compiled and type-checked by `prophecy check` with caret-underlined diagnostics.

Prophecy also supports build-time **Mermaid** rendering via ` ```mermaid ` fences (powered by `beautiful-mermaid`) with a built-in **Source** toggle.

Explore all 14 live diagrams and the complete DSL quick reference in [Blueprint Diagrams](../reference/blueprint.md), or browse every built-in component in [Built-in Components](../reference/components.md).

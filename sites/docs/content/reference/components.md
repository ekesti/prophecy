+++
cover = "/relay.webp"
title = "Built-in Components"
nav_title = "Components"
description = "Live interactive showcase and prop reference for every built-in Comark MDC component, landing primitive, figure, and prose override shipped with Prophecy."
badge = "Built-ins"
+++

# Built-in Components

Prophecy automatically registers its full `docsComponents` catalog in Comark — covering **13 core documentation MDC components & figures**, **4 landing layout primitives**, and **8 prose overrides** (`pre`, `blockquote`, `table`, `h2`–`h4`, `a`, `img`). Every component accepts inline `{key="value"}` attributes or typed `+++` TOML block props and renders with zero client hydration flash.

::inline-toc{depth=2}
::

## 1. Callout (`::callout` / `::alert`)

Admonition panel with semantic icon and tinted background. Supports `note`, `info`, `tip`, `important`, `warning`, `caution`, and `danger`.

::callout
+++
type = "important"
title = "Structured TOML props"
+++
Pass `type` and an optional custom `title` via a `+++` TOML block or inline `{type="tip"}` attributes. Omit `title` to use the localized label from `[docs.callout]`.
::

::alert{type="caution"}
`::alert` is a built-in alias for `::callout`. Standard GFM alerts (`> [!TIP]`, `> [!WARNING]`) also render through `Callout`.
::

::param-field
+++
name = "type"
type = "'note' | 'info' | 'tip' | 'important' | 'warning' | 'caution' | 'danger'"
default = '"note"'
+++
Selects icon and semantic `--p-tone-*` accent color. Validated by `prophecy check`.
::

::param-field
+++
name = "title"
type = "string"
+++
Optional heading override. Falls back to the localized callout label when omitted.
::

## 2. Tabs (`:::tabs` + `::tab`)

Accessible ARIA `tablist` with arrow-key / `Home` / `End` navigation, zero-flash SSR (tab 0 active on initial HTML), and cross-page `localStorage` sync via `group`.

:::tabs{group="pkg-manager" label="Package manager"}
::tab{label="Bun" value="bun" badge="Default"}

```bash
bun install
bun run build
```

::

::tab{label="Nix + Bun" value="nix"}

```bash
nix develop -c bun run check
nix develop -c bun run build
```

::
:::

::param-field
+++
name = "group / defaultValue / label"
type = "string"
+++
Props on `:::tabs`. `group` synchronizes selection across all tab groups sharing the same key; `defaultValue` sets the initial active tab `value`; `label` sets `aria-label` (defaults to `"Tabs"`).
::

::param-field
+++
name = "label / value / badge"
type = "string"
+++
Props on `::tab`. `label` is required; `value` defaults to `label`; `badge` renders a subtle pill beside the tab label.
::

## 3. CodeGroup (`::code-group`)

Combines multiple fenced code blocks into a single tabbed code well. Each child block automatically registers its tab label from `[filename]` or its language identifier, and supports `group` syncing just like `:::tabs`.

::code-group

```toml [prophecy.toml]
prophecy = 1

[site]
id = "example"
title = "Example Docs"
```

```toml [content/guides.toml]
preset = "docs"
title = "Guides"
```

::

::param-field
+++
name = "group / defaultValue / label"
type = "string"
+++
Optional synchronization key (`group`), initial tab (`defaultValue`), and accessible tablist label (`label`, default `"Code examples"`).
::

## 4. Steps (`:::steps` + `::step`)

Numbered vertical rail driven purely by CSS counters (`decimal-leading-zero`) for zero-JS SSR numbering.

:::steps
::step{title="Author content"}
Write Comark Markdown files directly under `content/` (or `content/<locale>/` when localizing).
::

::step{title="Validate strictly"}
Run `prophecy check --strict` to verify schemas, links, anchors, assets, and diagrams.
::

::step{title="Build static or SSR output"}
Run `prophecy build` to emit prerendered HTML, lazy search chunks, and AI Markdown twins.
::
:::

::param-field
+++
name = "title"
type = "string"
+++
Optional heading on each `::step` rendered beside its numbered rail marker.
::

## 5. Cards (`:::cards` + `::card`)

Responsive 2- or 3-column card grid. Cards with `href` render as interactive `<a>` elements with animated arrows (and automatic `target="_blank" rel="noopener noreferrer"` for external URLs); cards without `href` render as static `<article>` panels.

:::cards{cols=3}
::card{title="Getting Started" href="/guides" badge="Start" description="Scaffold a zero-TS Prophecy site and run your first build."}
::
::card{title="Authoring" href="/guides/authoring" description="Master TOML block props, code annotations, and includes."}
::
::card{title="Static Summary" badge="Info" description="Omit href to render a non-interactive callout tile."}
::
:::

::param-field
+++
name = "cols"
type = "2 | 3"
default = "2"
+++
Column count on `:::cards` (collapses cleanly to 1 column on narrow containers).
::

::param-field
+++
name = "title / href / description / badge / target / rel"
type = "string"
+++
Props on `::card`. Supports rich Markdown children in addition to `description`.
::

## 6. Accordion (`:::accordion` + `::accordion-item`)

Progressive-enhancement disclosures built on native `<details>` and `<summary>`. Works with zero client JavaScript, and animates smoothly via `grid-template-rows` when hydrated — including coordinated exclusive groups via `name`.

:::accordion
::accordion-item{title="Does Accordion work without JavaScript?" open=true name="demo-faq"}
Yes. Native `<details>` and `<summary>` elements toggle cleanly even when scripts are disabled.
::

::accordion-item{title="How do exclusive accordion groups work?" name="demo-faq"}
Pass the same `name` prop to sibling `::accordion-item` blocks so opening one smoothly closes its siblings.
::
:::

::param-field
+++
name = "title / open / name"
type = "string | boolean"
+++
Props on `::accordion-item`. `title` is required; `open = true` expands the item on initial render; `name` links sibling items into a mutually exclusive group.
::

## 7. FileTree (`::file-tree`)

Displays a directory hierarchy from typed TOML `entries` (strings or `{ name, comment, highlight, children }` tables) plus a `highlight` array — or from nested Markdown bullet lists in its default slot.

::file-tree
+++
title = "Minimal site"
highlight = ["prophecy.toml", "content/index.md"]
entries = [
"package.json",
{ name = "prophecy.toml", comment = "Site specification" },
{
name = "content/",
children = [
"index.md",
{ name = "guides.toml", comment = "preset = \"docs\"" },
{ name = "guides/", children = ["index.md", "authoring.md"] },
],
},
]
+++
::

::param-field
+++
name = "title / entries / highlight"
type = "string | FileTreeEntry[] | string[]"
+++
Optional header caption (`title`), structured file nodes (`entries`), and path or basename strings to accent-highlight (`highlight`).
::

## 8. Badge (`:badge` / `::badge`) & Highlight (`:hl` / `:highlight`)

Inline status pills and semantic text highlights backed by Prophecy's dual-theme palette.

Badges: :badge[Default]{variant="default"} :badge[Accent]{variant="accent"} :badge[Note]{variant="note"} :badge[Tip]{variant="tip"} :badge[Important]{variant="important"} :badge[Warning]{variant="warning"} :badge[Danger]{variant="danger"}

Highlights: :hl[soft accent]{color="accent"} · :hl[tip text]{color="tip" variant="text"} · :highlight[marker tint]{color="warning" variant="mark"}

Block-level badge with TOML block props:

::badge
+++
variant = "important"
label = "TOML Block Props"
+++
::

::param-field
+++
name = "variant / label (Badge)"
type = "'default' | 'accent' | 'note' | 'info' | 'tip' | 'important' | 'warning' | 'caution' | 'danger'"
default = '"default"'
+++
Color tone and optional explicit text `label` (or use inline `:badge[Text]` slot content).
::

::param-field
+++
name = "color / variant (Highlight / Hl)"
type = "color: 'orange' | 'accent' | 'blue' | 'note' | 'green' | 'tip' | 'purple' | 'important' | 'amber' | 'warning' | 'red' | 'caution' | 'danger'; variant: 'soft' | 'text' | 'mark'"
default = 'color="orange", variant="soft"'
+++
Inline `<mark>` highlight rendered via `:hl[...]` or `:highlight[...]`.
::

## 9. Kbd (`:kbd` / `::kbd`)

Tactile keyboard keycap chip supporting inline slot text (:kbd[/], :kbd[Esc]), scalar `value`, or a multi-key `keys` chord via TOML block props:

::kbd
+++
keys = ["⌘", "K"]
+++
::

::param-field
+++
name = "value / keys"
type = "string | string[]"
+++
Single key label (`value`) or an ordered array of keycaps (`keys`).
::

## 10. ParamField (`::param-field` / `::field`)

Structured API parameter and configuration field row designed for TOML block props.

::param-field
+++
name = "toc.depth"
type = "1 | 2 | 3 | 4 | 5"
required = false
default = "3"
+++
Maximum heading depth collected into the Table of Contents (`3` collects `h2` through `h4`).
::

::field
+++
name = "legacySidebar"
type = "boolean"
deprecated = true
+++
`::field` is a built-in alias for `::param-field`. Setting `deprecated = true` adds a warning badge and strikethrough styling on the field name.
::

::param-field
+++
name = "name / type / required / default / deprecated"
type = "string | boolean | unknown"
+++
`name` is required; `type` renders the signature code chip; `required` and `deprecated` render status badges; `default` renders after `=`.
::

## 11. InlineToc (`::inline-toc`)

Embeds an expandable Table of Contents anywhere inside the page body by reading headings from the active document context (or an explicit `items` array).

::inline-toc{depth=2}
::

::param-field
+++
name = "depth / items"
type = "number | TocItem[]"
default = "6"
+++
Maximum heading level to display (`depth`, clamped `1`–`6`) and optional explicit `items` override.
::

## 12. Blueprint (` ```blueprint `) & Shot (`::shot`)

Bundled directly from `@ekesti/blueprint-core` and `@ekesti/blueprint-svelte`. Author live, SSR-complete technical schematics inside fenced ` ```blueprint ` (or ` ```bp `) code blocks — complete with style variants, 8 ANSI color themes, click-to-pin path tracing, walkthrough steppers, toggleable layers, part inspector, and fullscreen pan/zoom.

```blueprint
title "Prophecy Compilation Flow"

row gap=2 align=center {
  md: box "Comark MD" color=blue detail="Markdown + TOML frontmatter + block props"
  ast: box "AST + Limn" accent detail="Syntax highlighting, link rewriting & Blueprint compilation"
  out: store "Static Output" fill=hatch color=green detail="HTML pages, .md twins, and per-locale search chunks"
}

md -> ast "parse"
ast -> out "emit"
```

See all 14 live interactive schematics and the full DSL quick reference in [Blueprint Diagrams](./blueprint.md). Use `::shot` (`src`, `alt`, `caption`, `chrome`, `url`) to frame product screenshots with optional browser chrome.

## 13. Prose overrides & `ProseImg`

Prophecy overrides 8 standard Markdown HTML elements automatically:

| Override          | Element        | Built-in enhancement                                                                                                                                  |
| ----------------- | -------------- | ----------------------------------------------------------------------------------------------------------------------------------------------------- |
| `ProsePre`        | `<pre>`        | Limn build-time tokens, `[filename]` header, line numbers, directives, copy button, keyboard scroll (`tabindex="0"`)                                  |
| `ProseBlockquote` | `<blockquote>` | Upgrades GFM alerts (`> [!TIP]`, `> [!WARNING]`, etc.) into `Callout`                                                                                 |
| `ProseTable`      | `<table>`      | Horizontally scrollable responsive wrapper with clean hairline rules                                                                                  |
| `ProseH2`–`H4`    | `<h2>`–`<h4>`  | Anchor links matching GitHub heading slugs with sticky header scroll margin                                                                           |
| `ProseA`          | `<a>`          | Automatic external link attributes (`target="_blank" rel="noopener noreferrer"`)                                                                      |
| `ProseImg`        | `<img>`        | Lazy loading, `<figcaption>` from title, and native `<dialog>` click-to-zoom lightbox (opt out via `data-no-zoom` or collection `image_zoom = false`) |

## Landing page primitives (`layout = "landing"`)

When a page sets `layout = "landing"`, Prophecy widens the frame to `76rem` and exposes four editorial composition blocks:

- **`::hero`** — `title` (supports `\n` breaks), `lead`, `actions = [{ label, to }]`, `install`, plus an optional art slot (such as a `blueprint` schematic).
- **`::chapter`** — `title`, `lead`, `columns = 1 | 2` editorial section wrapper.
- **`::feature`** — numbered feature card (`title`, `text`, `tag`, `link = { label, to }`, optional side figure slot).
- **`::directory`** — ruled 2- or 3-column index grid (`cols`, `items = [{ title, text, icon, to, tag }]`) backed by 39 lazily loaded Lucide icons.

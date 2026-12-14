+++
title = "Built-in Components"
nav_title = "Components"
description = "Live reference of all ten built-in Comark MDC components bundled with the Prophecy docs preset."
badge = "10 MDC"
+++

# Built-in Components

Prophecy ships ten built-in Comark MDC components (plus prose overrides for `pre`, `blockquote`, `table`, `h2`–`h4`, and `a`) automatically registered in `docsComponents`. Every component works out of the box with zero site code and accepts either inline `{key="value"}` props or structured `+++` TOML block props.

## 1. Callout (`::callout` / `::alert`)

Renders an archival admonition block with a 3px accent rule and corner register ticks. Supports `note`, `info`, `tip`, `important`, `warning`, `caution`, and `danger`.

::callout
+++
type = "important"
title = "Structured TOML props"
+++
Pass `type` and an optional custom `title` via a `+++` TOML block or inline attributes. When `title` is omitted, Prophecy uses the localized label from `[docs.callout]`.
::

::alert{type="caution"}
`::alert` is registered as a built-in alias for `::callout`.
::

## 2. Tabs (`:::tabs` + `::tab`)

Accessible tabbed panels with keyboard arrow navigation, zero-flash SSR (tab 0 active on initial HTML), and optional `group` synchronization across sibling tab blocks.

:::tabs{group="pkg-manager" label="Package manager"}
::tab{label="Bun" value="bun" badge="Default"}

```bash
bun install
bun run build
```

::

::tab{label="Direnv + Bun" value="direnv"}

```bash
direnv exec . bun run check
direnv exec . bun run build
```

::
:::

## 3. CodeGroup (`::code-group`)

Wraps multiple fenced code blocks into a single tabbed code well. Each block registers its tab label automatically from its `[filename]` or language identifier.

::code-group

```toml [prophecy.toml]
prophecy = 1

[site]
id = "example"
title = "Example Docs"
```

```toml [content/docs.toml]
preset = "docs"
title = "Documentation"
```

::

## 4. Steps (`:::steps` + `::step`)

Numbered vertical rail powered by pure CSS counters so step numbers render cleanly with zero client JavaScript.

:::steps
::step{title="Author content"}
Write Comark Markdown files under `content/<locale>/`.
::

::step{title="Verify strictly"}
Run `prophecy check --coverage --strict` to catch broken props or missing keys.
::

::step{title="Ship static output"}
Run `prophecy build` to emit prerendered HTML and per-locale search chunks.
::
:::

## 5. Cards (`:::cards` + `::card`)

Responsive 2- or 3-column card grid. Cards with `href` render as interactive links with animated arrows and accent corner ticks; cards without `href` render as static `<article>` panels.

:::cards{cols=3}
::card{title="Getting Started" href="/guides" badge="Guide" description="Create your first zero-code Prophecy docs site."}
::
::card{title="Authoring" href="/guides/authoring" description="See TOML block props and code highlighting in action."}
::
::card{title="Static Card" badge="Info" description="Omit href to render a non-interactive summary tile."}
::
:::

## 6. Accordion (`:::accordion` + `::accordion-item`)

Progressive-enhancement disclosure group built on native `<details>` and `<summary>` elements. Supports `title`, `open`, and native exclusive-group `name`.

:::accordion
::accordion-item{title="Does Accordion require client JavaScript?" open=true}
No. `<details>` and `<summary>` work natively in every browser, including when JavaScript is disabled.
::

::accordion-item{title="Can multiple items share a native exclusive group?"}
Yes. Pass the same `name` prop to sibling `::accordion-item` blocks to link them with native HTML accordion semantics.
::
:::

## 7. FileTree (`::file-tree`)

Displays a directory hierarchy from structured TOML `entries` (strings or `{ name, comment, highlight, children }` tables) plus a `highlight` path array, or from nested Markdown lists in its default slot.

::file-tree
+++
title = "Minimal site"
highlight = ["prophecy.toml", "content/en/index.md"]
entries = [
"package.json",
{ name = "prophecy.toml", comment = "Site specification" },
{
name = "content/",
children = [
"guides.toml",
{ name = "en/", children = ["index.md"] },
],
},
]
+++
::

## 8. Badge (`:badge` / `::badge`)

Archival status pill with tabular numerals. Supports `default`, `accent`, `note`, `info`, `tip`, `important`, `warning`, `caution`, and `danger` variants.

Inline examples: :badge[Default]{variant="default"} :badge[Accent]{variant="accent"} :badge[Note]{variant="note"} :badge[Tip]{variant="tip"} :badge[Important]{variant="important"} :badge[Warning]{variant="warning"} :badge[Danger]{variant="danger"}.

## 9. Kbd (`:kbd` / `::kbd`)

Tactile keyboard keycap chip supporting inline slot text, `value`, or a multi-key `keys` array via TOML block props.

Inline keycaps: press :kbd[/] to focus search, :kbd[Esc] to dismiss dialogs, or use the chord below:

::kbd
+++
keys = ["⌘", "K"]
+++
::

## 10. ParamField (`::param-field` / `::field`)

Structured API parameter and configuration field row built for TOML block props (`name`, `type`, `required`, `default`, `deprecated`).

::param-field
+++
name = "toc.depth"
type = "1 | 2 | 3 | 4 | 5"
default = "3"
+++
Maximum heading depth collected into the page table of contents. Depth `3` collects `h2`, `h3`, and `h4`.
::

::field
+++
name = "legacySidebar"
type = "boolean"
deprecated = true
+++
`::field` is registered as a built-in alias for `::param-field`, and `deprecated = true` applies a warning badge and strikethrough styling.
::

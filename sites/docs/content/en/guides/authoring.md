+++
cover = "/vault.webp"
title = "Authoring with Comark"
nav_title = "Authoring"
description = "Showcase of Comark Markdown, structured TOML block props, fenced code annotations, GFM alerts, and built-in MDC components."
badge = "Comark"
+++

# Authoring with Comark

Prophecy parses every Markdown document with [Comark](https://comark.dev/) and `comark-toml`. Authors get TOML frontmatter (`+++`), typed TOML block props on any component, dual-theme Limn highlighting, and GitHub-flavored Markdown tables and alerts.

## TOML block props and file trees

Instead of squeezing JSON into inline HTML attributes, open a `+++` TOML block immediately after a component opener. `comark-toml` preserves arrays, booleans, numbers, and nested tables cleanly.

::file-tree
+++
title = "sites/docs"
highlight = ["prophecy.toml", "content/guides.toml", "content/zh-Hans/_strings.toml"]
entries = [
{ name = "package.json", comment = "Only @ekesti/prophecy in devDependencies" },
{ name = "prophecy.toml", comment = "Spec, locales, nav, repo, versions" },
{
name = "content/",
children = [
{ name = "guides.toml", comment = "preset = \"docs\"" },
{ name = "reference.toml", comment = "preset = \"docs\"" },
{
name = "en/",
children = [
"index.md",
{ name = "guides/", children = ["index.md", "authoring.md", "i18n.md"] },
{ name = "reference/", children = ["index.md", "components.md"] },
],
},
{
name = "zh-Hans/",
children = [
{ name = "_strings.toml", comment = "100% localized UI chrome" },
"index.md",
{ name = "guides/", children = ["index.md"] },
],
},
],
},
]
+++
::

## Fenced code annotations and line directives

Fenced code blocks support a `[filename]` header, `{1,4-6}` line highlighting, `lines` for line numbers, `vars` to opt into `[vars]` placeholder interpolation, and trailing comment directives for diffs (`[!code ++]` / `[!code --]`), focus (`[!code focus]`), and diagnostics (`[!code error]` / `[!code warning]`). [Limn](https://github.com/ekesti/limn) tokenizes the code at build time. To highlight an inline TypeScript type, append `{.ts-type}` to its closing backtick: `Record<string, boolean>`{.ts-type}.

```toml [prophecy.toml] {1,4-6} lines
prophecy = 1

[site]
id = "prophecy-docs"
title = { en = "Prophecy Docs", zh-Hans = "Prophecy 文档" }
description = "Zero-code Comark documentation powered by Prophecy."

[theme]
scheme = "auto" # [!code ++]
```

## Mermaid diagrams

Use a `mermaid` fence to render a diagram at build time. Select **Source** to inspect the input. If the renderer cannot parse the diagram, readers see the original code instead.

```mermaid
flowchart TD
  A[Markdown] --> B[Comark]
  B --> C[Page]
  B --> D[Search index]
```

## Synchronized tabs and code groups

Use `:::tabs` with a shared `group` name to synchronize tab selections across the page and persist the reader's choice in `localStorage`.

:::tabs{group="format" label="Prop syntax comparison"}
::tab{label="TOML block props" value="toml" badge="Typed"}
Use `+++` blocks whenever a component takes structured arrays, nested tables, or multiline configuration:

```md
::file-tree
+++
title = "Workspace"
highlight = ["prophecy.toml"]
entries = ["prophecy.toml", "content/"]
+++
::
```

::

::tab{label="Inline attributes" value="inline"}
Use `{key="value"}` braces for concise scalar props on inline or container components:

```md
::card{title="Components" href="/reference/components" badge="10 built-in"}
::
```

::
:::

Wrap multiple fenced code blocks in `::code-group` so each block registers its own tab from its `[filename]` or language identifier:

::code-group

```ts [parse.ts]
import { parseMarkdown } from 'comark'
import toml from 'comark-toml'

export async function parse(source: string) {
  return parseMarkdown(source, {
    autoClose: false,
    plugins: [toml()],
  })
}
```

```bash [check.sh]
prophecy check sites/docs --coverage --strict
prophecy build sites/docs
```

::

## Accordions, badges, and keyboard shortcuts

Native `<details>` disclosures work with zero client JavaScript, while badges and keycaps add scannable metadata inline.

:::accordion
::accordion-item{title="Why does Prophecy pass autoClose: false?" open=true}
Authored documentation should fail loudly during `prophecy check` when a TOML block or component fence is unclosed, rather than silently healing syntax errors at build time.
::

::accordion-item{title="How do relative .md links behave?"}
Relative links such as `[Getting Started](./index.md)` or `[Components](../reference/components.md)` are rewritten automatically to localized site paths. Links that escape the collection root resolve to `[repo]` blob URLs.
::

::accordion-item{title="Can a site override built-in components?"}
Yes. Even though a zero-code site needs no `src/` folder, adding `src/components.ts` exporting `components` lets any site override built-in components or register custom ones.
::
:::

Use inline badges for short status labels: :badge[Comark 0.10]{variant="accent"} :badge[Zero JS]{variant="tip"} :badge[Dual Theme]{variant="info"} :badge[Strict Mode]{variant="warning"}.

Block-level badges also accept TOML block props:

::badge
+++
variant = "important"
label = "TOML Block Props"
+++
::

Readers can jump directly into search with :kbd[/] or :kbd[⌘] :kbd[K], move across results with :kbd[↑] and :kbd[↓], and confirm with :kbd[Enter].

## GitHub-flavored alerts and tables

Standard GFM alert blockquotes automatically upgrade into Prophecy's `Callout` component with localized titles:

> [!TIP]
> Prefer `> [!TIP]` and `> [!WARNING]` when writing portable Markdown that also needs to render cleanly on GitHub, and use `::callout` with TOML props when you want a custom heading.

> [!WARNING]
> Running `prophecy check --strict` promotes warnings — such as unused keys in `_strings.toml` or prefix ordering conflicts — into build-failing errors.

| Feature                    | Syntax                               | Build-time behavior                                                    |
| -------------------------- | ------------------------------------ | ---------------------------------------------------------------------- |
| TOML frontmatter           | `+++ ... +++`                        | Validated by `frontmatter_schema`                                      |
| TOML block props           | `::name` + `+++ ... +++`             | Preserves arrays, tables, booleans, numbers                            |
| Code filename & highlights | ` ```toml [file] {1,4-6} lines `     | Dual-theme Limn tokens + copy button                                   |
| Code line directives       | `[!code ++]`, `--`, `focus`, `error` | Diff markers, focus dimming, severity lines                            |
| Footnotes & emoji          | `[^1]` and `:sparkles:`              | Built-in Comark footnotes and emoji plugins                            |
| Includes & snippets        | `::include{src="..."}` & `<<< path`  | Inlined at build time with path-safety                                 |
| Template variables         | `{{key}}` from `[vars]`              | Substituted in prose (`\{{key}}` raw; add `vars` fence meta to opt in) |
| GFM alerts                 | `> [!TIP]` / `> [!WARNING]`          | Rendered via `ProseBlockquote` → `Callout`                             |
| Relative `.md` links       | `[i18n](./i18n.md)`                  | Rewritten to locale-prefixed Prophecy URLs                             |

Next, learn how Prophecy structures collections and localization in [Collections & i18n](./i18n.md), or inspect every built-in component in the [Components Reference](../reference/components.md).

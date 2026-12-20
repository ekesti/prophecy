+++
layout = "docs"
cover = "/outpost.webp"
title = "Prophecy Docs"
description = "Build a documentation site with Comark, TOML, built-in search, and support for multiple languages."
badge = "v0.2"
+++

# Prophecy Docs

Prophecy turns a `prophecy.toml` spec and a folder of Comark Markdown files into a static documentation site with **zero application code** — no `src/`, no `vite.config.ts`, and no `tsconfig.json`.

::callout
+++
type = "tip"
title = "Zero-code docs preset"
+++
This entire site lives under `sites/docs/` with only `@ekesti/prophecy` in `devDependencies`. Prophecy supplies the SvelteKit shell, dual-theme Limn highlighting, lazy per-locale search index, page AI actions, and all built-in MDC components automatically.
::

## Explore the documentation

:::cards{cols=2}
::card{title="Getting Started" href="/guides" badge="Start" description="Scaffold a zero-code documentation site from a single prophecy.toml file and run your first static build."}
::
::card{title="Authoring with Comark" href="/guides/authoring" description="Combine TOML frontmatter, structured TOML block props, fenced code annotations, and GFM alerts."}
::
::card{title="Collections & i18n" href="/guides/i18n" description="Organize multi-collection docs, configure BCP 47 locale fallback chains, and track translation coverage."}
::
::card{title="Spec, CLI & Components" href="/reference" description="Inspect every prophecy.toml field, CLI command flag, and all built-in MDC components."}
::
:::

## Quickstart in three files

Declare the site spec, mark a collection with `preset = "docs"`, and wire the `prophecy` CLI scripts in `package.json`:

::code-group

```toml [prophecy.toml]
prophecy = 1

[site]
id = "my-docs"
title = "My Docs"
description = "Documentation powered by Prophecy."

[theme]
scheme = "auto"
```

```toml [content/guides.toml]
preset = "docs"
title = "Guides"

[order]
"." = ["authoring", "i18n"]
```

```json [package.json] vars
{
  "name": "@example/docs",
  "private": true,
  "type": "module",
  "scripts": {
    "dev": "prophecy dev",
    "build": "prophecy build",
    "preview": "prophecy preview",
    "check": "prophecy check --strict"
  },
  "devDependencies": {
    "@ekesti/prophecy": "^{{version}}"
  }
}
```

::

## Key capabilities

- **Comark + TOML block props** — pass nested tables, arrays, and typed booleans directly to components with `+++` blocks instead of fragile string attributes.
- **Build-time highlighting** — [Limn](https://github.com/ekesti/limn) tokenizes code at build time. CSS handles light and dark themes without shipping a highlighter to the browser.
- **Per-locale lazy search** — press :kbd[/] or :kbd[⌘] :kbd[K] to search headings and body copy with per-locale chunks loaded on demand.
- **First-class localization** — strict cross-locale file identity, customizable `_strings.toml` chrome, and graceful fallback banners for untranslated pages.

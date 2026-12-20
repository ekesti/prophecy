+++
cover = "/vault.webp"
title = "Getting Started"
nav_title = "Getting Started"
description = "Create, validate, and build a zero-code Comark documentation site with Prophecy in minutes."
badge = "Guide"
+++

# Getting Started

Prophecy activates the documentation preset whenever `[site].preset = "docs"`, a collection sets `preset = "docs"`, or an individual entry declares `layout = "docs"`. You author TOML and Markdown; Prophecy synthesizes the SvelteKit workspace behind the scenes.

::callout
+++
type = "note"
title = "Prerequisites"
+++
Prophecy runs on **Bun >= 1.4.2** and ships everything required for authoring, syntax highlighting, and static prerendering inside `@ekesti/prophecy`.
::

## Create a zero-code docs site

:::steps
::step{title="Declare package.json"}
Create a site package whose only devDependency is `@ekesti/prophecy`. No `src/`, `vite.config.ts`, or `tsconfig.json` is needed.

```json [package.json] vars
{
  "name": "@ekesti/docs",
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

::step{title="Configure prophecy.toml"}
Declare `prophecy = 1`, site metadata, locales, top navigation, repository metadata (for edit links), theme scheme, and optional version links.

```toml [prophecy.toml]
prophecy = 1

[site]
id = "prophecy-docs"
title = { en = "Prophecy Docs", zh-Hans = "Prophecy 文档" }

[i18n]
default = "en"
locales = ["en", "zh-Hans"]

[theme]
scheme = "auto"
```

::

::step{title="Define a docs collection"}
Add `content/guides.toml` with `preset = "docs"` and an optional `[order]` table to pin sidebar ordering.

```toml [content/guides.toml]
preset = "docs"
title = { en = "Guides", zh-Hans = "指南" }

[order]
"." = ["authoring", "i18n"]
```

::

::step{title="Validate and build"}
Run `prophecy check` to validate schemas, order lists, cross-locale identity, strings, and every Markdown body, then run `prophecy build` to prerender static HTML.

```bash
bun run check
bun run build
```

::
:::

## Choose your workflow

:::tabs{group="workflow" label="Workflow options"}
::tab{label="Workspace scripts" value="workspace" badge="Recommended"}
Run scripts inside the site package using Bun workspace filters:

```bash
bun run --filter @ekesti/docs dev
bun run --filter @ekesti/docs check
bun run --filter @ekesti/docs build
bun run --filter @ekesti/docs preview
```

::

::tab{label="Direct CLI" value="cli"}
Pass the site directory directly to the `prophecy` binary from the repository root:

```bash
prophecy dev sites/docs --port 4179 --open
prophecy check sites/docs --coverage --strict
prophecy build sites/docs --out build
```

::
:::

## Next steps

Continue to [Authoring with Comark](./authoring.md) to explore TOML block props and built-in MDC components, or read [Collections & i18n](./i18n.md) to configure multi-locale documentation. For every spec key and CLI flag, see the [Spec & CLI Reference](../reference/index.md).

+++
cover = "/vault.webp"
title = "Getting Started"
nav_title = "Getting Started"
description = "Install Prophecy, scaffold a zero-TS documentation site, run validation and builds, and deploy with static or server adapters."
badge = "Start"
+++

# Getting Started

Prophecy turns a declarative `prophecy.toml` specification and Comark Markdown files into a production documentation portal with **zero application code**. When you set `[site].preset = "docs"`, configure a collection with `preset = "docs"`, or mark a page with `layout = "docs"`, Prophecy synthesizes the full SvelteKit shell — complete with responsive sidebar navigation, floating Table of Contents, lazy search, build-time Limn highlighting, Blueprint SVG diagrams, and AI-native Markdown endpoints.

::callout
+++
type = "note"
title = "Prerequisites"
+++
Prophecy requires **Bun >= 1.4.2**. Every core dependency — SvelteKit, Vite, Comark, `comark-toml`, Limn, `beautiful-mermaid`, and Blueprint — ships inside `@ekesti/prophecy`.
::

## Scaffold with `prophecy init`

The fastest way to start a new standalone site is `prophecy init`, which creates a minimal zero-TS project using the progressive single-locale layout:

:::steps
::step{title="Create a directory and install Prophecy"}
Initialize an empty folder and install `@ekesti/prophecy` as a dev dependency:

```bash
mkdir field-notes && cd field-notes
bun add -d @ekesti/prophecy
```

::

::step{title="Run prophecy init"}
Pass `--title` to customize the site title (otherwise Prophecy humanizes the directory name):

```bash
bun run prophecy init --title "Field Notes"
```

This writes three files: `prophecy.toml`, `content/index.md`, and `package.json`. Pass `--force` to overwrite an existing scaffold.
::

::step{title="Start the dev server"}
Launch the local server with live reload and granular Markdown HMR:

```bash
bun run dev
```

Your site opens on `http://localhost:4179` by default.
::
:::

## Manual three-file setup

If you are adding Prophecy to an existing repository or monorepo workspace, three files are all you need:

::code-group

```toml [prophecy.toml]
#:schema ./node_modules/@ekesti/prophecy/schema/prophecy.schema.json
prophecy = 1

[site]
id = "field-notes"
title = "Field Notes"
description = "Technical guides and reference documentation."

[[nav]]
to = "guides"

[theme]
scheme = "auto"
accent = "#6A7038"
accent_dark = "#A0A77B"

[vars]
version = "0.2.0"
```

```toml [content/guides.toml]
#:schema ./node_modules/@ekesti/prophecy/schema/collection.schema.json
preset = "docs"
title = "Guides"

[order]
"." = ["authoring", "deployment"]
```

```json [package.json] vars
{
  "name": "@example/docs",
  "private": true,
  "type": "module",
  "scripts": {
    "dev": "prophecy dev",
    "check": "prophecy check --strict",
    "build": "prophecy build",
    "preview": "prophecy preview"
  },
  "devDependencies": {
    "@ekesti/prophecy": "^{{version}}"
  }
}
```

::

That minimal structure produces the following workspace layout:

::file-tree
+++
title = "field-notes"
highlight = ["prophecy.toml", "content/guides.toml", "content/index.md"]
entries = [
{ name = "package.json", comment = "CLI scripts and @ekesti/prophecy" },
{ name = "prophecy.toml", comment = "Spec version 1, site, nav, theme" },
{
name = "content/",
children = [
{ name = "index.md", comment = "Root page (/)" },
{ name = "guides.toml", comment = "Docs collection spec" },
{
name = "guides/",
children = [
{ name = "index.md", comment = "Collection landing (/guides)" },
"authoring.md",
"deployment.md",
],
},
],
},
{ name = "static/", comment = "Optional logos, favicons, and covers" },
]
+++
::

## Day-to-day CLI workflow

Choose whichever invocation style fits your repository setup — scripts inside the site package or direct CLI calls from a monorepo root:

:::tabs{group="workflow" label="CLI workflow"}
::tab{label="Package scripts" value="scripts" badge="Recommended"}
Run scripts from inside your site folder or via Bun workspace filters:

```bash
bun run dev        # Live reload at http://localhost:4179
bun run check      # Validate spec, links, anchors, assets, MDC, Blueprint & Mermaid
bun run build      # Prerender production output into build/
bun run preview    # Serve build/ locally before deploying
```

::

::tab{label="Direct CLI" value="direct"}
Pass the target directory as the first positional argument to any `prophecy` command:

```bash
prophecy dev sites/docs --port 4179 --open
prophecy check sites/docs --strict
prophecy build sites/docs --out dist
prophecy preview sites/docs --port 4180
```

::
:::

> [!TIP]
> Run `prophecy check --strict` in CI before `prophecy build`. Strict mode promotes warnings (unused `_strings.toml` keys, order prefix contradictions, and Blueprint warnings) into build-failing errors.

## Progressive single-locale vs multi-locale layout

Prophecy follows a **progressive complexity** rule for content folders:

- **Single-locale sites (default)** — Omit `[i18n]` (or keep a single locale) and place pages directly under `content/`: `content/index.md`, `content/guides/index.md`, `content/guides/authoring.md`. No `en/` nesting is needed.
- **Multi-locale sites** — Add `[i18n]` with `locales = ["en", "zh-Hans"]` and mirror your pages under `content/en/` and `content/zh-Hans/`. Default-locale URLs stay unprefixed (`/guides`), while secondary locales receive a BCP 47 prefix (`/zh-Hans/guides`).

See [Collections, Navigation & i18n](./structure.md) for full details on fallback chains, `_strings.toml`, and translation coverage reporting.

## Deployment targets and adapters

By default, Prophecy uses its built-in **zero-dependency static adapter** (`[build] adapter = "static"`, `out = "build"`), which writes prerendered HTML, Vite assets, per-locale search chunks, `sitemap.xml`, `llms.txt`, and `.md` twins directly to `build/`. You can host `build/` on any static CDN or edge host (Cloudflare Pages, Netlify, GitHub Pages, Vercel Static, S3, or Nginx).

For server-rendered deployments — including live `Accept: text/markdown` HTTP content negotiation on every page route — configure `[build].adapter` in `prophecy.toml` or pass any SvelteKit `Adapter` instance in `prophecy.config.ts`:

:::tabs{group="deploy" label="Adapter configuration"}
::tab{label="Static (default)" value="static" badge="Default"}
Zero extra packages required. Emits a self-contained static directory:

```toml [prophecy.toml]
[build]
adapter = "static"
out = "build"
```

::

::tab{label="Vercel / Node / Auto" value="builtin"}
Prophecy resolves `@sveltejs/adapter-vercel`, `@sveltejs/adapter-node`, or `@sveltejs/adapter-auto` directly from your site's `devDependencies`:

```toml [prophecy.toml]
[build]
adapter = "vercel" # or "node" | "auto"
```

::

::tab{label="Cloudflare / Netlify / Custom" value="custom"}
Pass any SvelteKit adapter (such as `@sveltejs/adapter-cloudflare` or `@sveltejs/adapter-netlify`) through `prophecy.config.ts`:

```ts [prophecy.config.ts]
import { defineConfig } from '@ekesti/prophecy'
import adapter from '@sveltejs/adapter-cloudflare'

export default defineConfig({
  adapter: adapter(),
})
```

::
:::

## Troubleshooting

:::accordion
::accordion-item{title="Where do .prophecy/ and .svelte-kit/ come from?" open=true}
Prophecy materializes its overlaid SvelteKit shell inside `.prophecy/app/` and runs `svelte-kit sync` into `.svelte-kit/`. Both folders are ephemeral build artifacts — add `.prophecy/` and `.svelte-kit/` to `.gitignore` and never hand-edit generated files inside them. Run `prophecy sync` whenever you want fresh TypeScript definitions for virtual modules.
::

::accordion-item{title="Why did prophecy check report a broken internal link or anchor?"}
`prophecy check` parses every Markdown file with `github_heading_ids()` and validates every internal route, relative `.md` link, `#heading-anchor`, `[[nav]]` target, and `[[footer.groups]]` link. Check that your anchor matches the GitHub-style slug of the target heading and that any root-relative asset exists in `static/` or as a co-located content asset.
::

::accordion-item{title="Why are my fenced code blocks not expanding {{vars}}?"}
Template variable interpolation from `[vars]` intentionally skips inline code and fenced code blocks by default so code examples stay literal. Add the standalone `vars` meta token to the opening fence (for example ` ```json [package.json] vars `) on blocks where you want `{{key}}` substituted.
::

::accordion-item{title="Can I add custom Svelte pages or components later?"}
Yes. Without changing your spec, you can add `src/components.ts` (custom Comark MDC components), `src/slots.ts` (named layout slots), `content/_theme.css` (CSS overrides), or individual SvelteKit routes under `src/routes/`. Prophecy overlays `src/routes/` file-by-file on top of its default shell.
::
:::

## Next steps

Continue to [Authoring & Comark](./authoring.md) to master TOML frontmatter, structured block props, code annotations, and Blueprint diagrams, or jump to the [Configuration & CLI Reference](../reference/index.md) for every spec field.

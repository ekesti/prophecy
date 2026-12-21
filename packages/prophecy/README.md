### @ekesti/prophecy

Build a production documentation portal or multilingual site from TOML and Comark Markdown. Prophecy `0.2.0` ships a neutral, de-branded SvelteKit shell, `docs` / `landing` / `page` layouts, typo-tolerant inverted search, build-time Limn syntax highlighting, live interactive Blueprint schematics, and AI-native Markdown endpoints out of the box — add custom CSS layers, split plugins, layout slots, or Svelte routes only when you need them.

#### Quickstart

Use [Bun](https://bun.sh/) 1.4.2 or later. Scaffold a minimal zero-TS site in a new directory:

```sh
mkdir my-docs && cd my-docs
bun add -d @ekesti/prophecy
bun run prophecy init --title "Field Notes"
bun run dev
```

`prophecy init` creates `prophecy.toml`, `content/index.md`, and `package.json`:

```toml [prophecy.toml]
#:schema ./node_modules/@ekesti/prophecy/schema/prophecy.schema.json
prophecy = 1

[site]
id = "field-notes"
title = "Field Notes"
description = "Field Notes documentation."
preset = "docs"

[theme]
scheme = "auto"
```

```md [content/index.md]
+++
title = "Field Notes"
description = "Welcome to Field Notes."
+++

# Field Notes

Edit `content/index.md` to start writing your site.
```

The docs preset includes responsive sidebar navigation (with dividers and `[groups]`), floating Table of Contents, lazy per-locale typo-tolerant search, build-time Limn syntax highlighting (with `[!code ++]`, `--`, `focus`, `error`, `warning` directives), fenced ` ```blueprint ` schematics (with 8 ANSI color themes, 4 style variants, walkthroughs, layers, and pan/zoom), Mermaid diagrams, `::include` partials, `<<<` snippets, `[vars]` interpolation, footnotes, emoji, `ProseImg` click-to-zoom lightbox, Page AI Actions, and `Accept: text/markdown` + `Vary: Accept` negotiation.

#### Content layout & `_` conventions

- **Progressive single-locale layout** — start with `content/index.md` and subfolders directly under `content/`. When you add locales under `[i18n]`, mirror pages under `content/<locale>/`.
- **`_` infrastructure** — prefix non-routable content directories and files with `_`:
  - `content/_data/` (or `content/<locale>/_data/`): typed TOML data files
  - `content/_strings.toml` (or `content/<locale>/_strings.toml`): localized UI chrome overrides
  - `content/_partials/`: Markdown fragments embedded via `::include{src="..."}`
  - `content/_assets/`: shared media served at `/_assets/*` across locales
  - `content/_theme.css`: site stylesheet auto-loaded into `@layer prophecy.user`

#### Theming & brand layers

Prophecy orders its 8 CSS cascade layers predictably:

```css
@layer prophecy.ui, prophecy.tokens, prophecy.base, prophecy.prose, prophecy.components, prophecy.plugins, prophecy.brand, prophecy.user;
```

- **Brand layer (`@layer prophecy.brand`)** — attach a reusable brand package in `prophecy.toml`, either as a string (`[theme] brand = "@ekesti/brand/prophecy"`) or a parameterized factory table (`[theme.brand] from = "@ekesti/brand/prophecy"`), to inherit its palette, fonts, mark, and defaults without overriding explicit site settings.
- **User overrides (`@layer prophecy.user`)** — add `content/_theme.css`, `src/theme.css`, or set `[theme] css = "..."` to override tokens or styles on top of core, plugin, and brand layers. Set `grain = false` in `[theme]` to disable the paper grain overlay.

#### Search, SEO & AI endpoints

- **Inverted v2 search** — per-locale chunks load lazily on first search (`/` or `Cmd/Ctrl+K`) with Damerau-Levenshtein typo tolerance, CJK bigrams, code-symbol tokenization, and collection filter pills.
- **Discovery & AI routes** — automatic `/sitemap.xml` (with `hreflang` alternates), `/robots.txt`, `/llms.txt`, `/llms-full.txt`, `/<slug>.md` mirrors, optional `/feed.xml` (`[seo] rss = true`), Schema.org JSON-LD `@graph`, and live `Accept: text/markdown` negotiation with `Vary: Accept`.

#### Commands

Run `bun run prophecy <command>` from the site directory. Pass a directory after the command to work on another site.

| Command            | Purpose                                                                                                            |
| ------------------ | ------------------------------------------------------------------------------------------------------------------ |
| `init`             | Scaffold a minimal zero-TS site (`prophecy.toml`, `content/index.md`, `package.json`).                             |
| `dev`              | Start the development server with granular Markdown HMR.                                                           |
| `check --strict`   | Validate spec, order, i18n, strings, internal links & `#anchors`, assets, MDC tags, Mermaid, and Blueprint blocks. |
| `check --coverage` | Report per-locale page, data, and UI string translation coverage.                                                  |
| `build`            | Prerender static HTML (`build/`) or build with `vercel`, `node`, `auto`, or custom SvelteKit adapters.             |
| `preview`          | Serve the last production build locally.                                                                           |
| `sync`             | Generate the SvelteKit workspace and virtual module types.                                                         |

#### Extend a site

- Add locales under `[i18n]` and mirror Markdown paths in `content/<locale>/`.
- Register split client/server Prophecy plugins via `plugins = [...]` in `prophecy.toml` or `prophecy.config.ts`.
- Inject UI into any of the **11 named layout slots** (`navStart`, `navEnd`, `banner`, `sidebarTop`, `sidebarBottom`, `docBefore`, `docAfter`, `asideTop`, `asideBottom`, `footerBefore`, `footerAfter`) via `src/slots.ts` or plugins.
- Define custom Comark components in `src/components.ts` or override individual SvelteKit routes in `src/routes/`.
- Keep edits out of `.prophecy/` and `.svelte-kit/`. Prophecy regenerates both directories.

See the [Prophecy documentation site](https://github.com/ekesti/prophecy/tree/main/sites/docs) and the [Configuration & CLI Reference](https://github.com/ekesti/prophecy/blob/main/sites/docs/content/reference/index.md).

#### License

[AGPL-3.0-only](https://github.com/ekesti/prophecy/blob/main/LICENSE). Bundled `@ekesti/blueprint-core` and `@ekesti/blueprint-svelte` retain their MIT license, and the bundled `comark-toml` plugin retains its [MIT license](https://github.com/ekesti/prophecy/blob/main/packages/comark-toml/LICENSE).

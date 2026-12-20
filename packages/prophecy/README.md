### @ekesti/prophecy

Build a documentation portal or multilingual site from TOML and Comark Markdown. Prophecy ships a neutral, de-branded SvelteKit shell, docs preset, search, syntax highlighting, and static build out of the box — add custom CSS layers, plugins, or Svelte routes only when you need them.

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

The docs preset includes navigation, lazy search, a table of contents, build-time syntax highlighting (with code diffs, focus, and diagnostics), Mermaid and `::blueprint` diagrams, footnotes, emoji, and page AI actions. For a plain Markdown site, omit `preset = "docs"`, or set `preset = "docs"` per collection in `content/<collection>.toml`.

#### Content layout & `_` conventions

- **Progressive single-locale layout** — start with `content/index.md` and subfolders directly under `content/`. When you add locales under `[i18n]`, mirror pages under `content/<locale>/`.
- **`_` infrastructure** — prefix non-routable content directories and files with `_`:
  - `content/_data/` (or `content/<locale>/_data/`): typed TOML data files
  - `content/_strings.toml` (or `content/<locale>/_strings.toml`): localized UI chrome overrides
  - `content/_partials/`: Markdown fragments embedded via `::include{src="..."}`
  - `content/_theme.css`: site stylesheet auto-loaded into `@layer prophecy.user`

#### Theming & brand layers

Prophecy orders its CSS cascade layers predictably:

```css
@layer prophecy.ui, prophecy.tokens, prophecy.base, prophecy.prose, prophecy.components, prophecy.brand, prophecy.user;
```

- **Brand layer (`@layer prophecy.brand`)** — attach a reusable brand package in `prophecy.toml`, for example `[theme] brand = "@ekesti/brand/prophecy"`, to inherit its palette, fonts, mark, and defaults without overriding explicit site settings.
- **User overrides (`@layer prophecy.user`)** — add `content/_theme.css`, `src/theme.css`, or set `[theme] css = "..."` to override tokens or styles on top of core and brand layers. Set `grain = false` in `[theme]` to disable the paper grain overlay.

#### Commands

Run `bun run prophecy <command>` from the site directory. Pass a directory after the command to work on another site.

| Command            | Purpose                                                                                            |
| ------------------ | -------------------------------------------------------------------------------------------------- |
| `init`             | Scaffold a minimal zero-TS site (`prophecy.toml`, `content/index.md`, `package.json`).             |
| `dev`              | Start the development server with granular Markdown HMR.                                           |
| `check --strict`   | Validate spec, i18n, strings, internal links & `#anchors`, assets, MDC tags, and Mermaid diagrams. |
| `check --coverage` | Report per-locale page, data, and UI string translation coverage.                                  |
| `build`            | Prerender the site into `build/` by default.                                                       |
| `preview`          | Serve the last production build locally.                                                           |
| `sync`             | Generate the SvelteKit workspace and virtual module types.                                         |

#### Extend a site

- Add locales under `[i18n]` and mirror Markdown paths in `content/<locale>/`.
- Register Prophecy plugins via `plugins = [...]` in `prophecy.toml` or `prophecy.config.ts`.
- Define Comark components in `src/components.ts` or override individual SvelteKit routes in `src/routes/`.
- Keep edits out of `.prophecy/` and `.svelte-kit/`. Prophecy regenerates both directories.

See the [docs example](https://github.com/ekesti/prophecy/tree/main/sites/docs) and the [configuration reference](https://github.com/ekesti/prophecy/blob/main/sites/docs/content/en/reference/index.md).

#### License

[AGPL-3.0-only](https://github.com/ekesti/prophecy/blob/main/LICENSE). Bundled `@ekesti/blueprint` is [AGPL-3.0-only](https://github.com/ekesti/prophecy/blob/main/packages/blueprint/LICENSE), and the bundled `comark-toml` plugin retains its [MIT license](https://github.com/ekesti/prophecy/blob/main/packages/comark-toml/LICENSE).

### @ekesti/prophecy

Build a multilingual site or documentation portal from TOML and Markdown. Prophecy supplies the SvelteKit app, routes, and static build. Add your own Svelte pages or components when you need them.

#### Install

Use [Bun](https://bun.sh/) 1.4.2 or later. In a new directory:

```sh
bun add -d @ekesti/prophecy
mkdir -p content/en
```

#### Create a docs site

Create `prophecy.toml` in the project root:

```toml
#:schema node_modules/@ekesti/prophecy/schema/prophecy.schema.json
prophecy = 1

[site]
id = "field-notes"
title = "Field Notes"
preset = "docs"
```

Add `content/en/index.md`:

```md
# Field Notes

## First observation

Write your first page in Markdown.
```

Start the development server:

```sh
bun run prophecy dev
```

The docs preset includes navigation, search, a table of contents, and build-time syntax highlighting. For a plain Markdown site, omit `preset = "docs"`. To use the docs layout for just one collection, set it in `content/<collection>.toml` instead.

#### Commands

Run `bun run prophecy <command>` from the site directory. Pass a directory after the command to work on another site.

| Command            | Purpose                                                     |
| ------------------ | ----------------------------------------------------------- |
| `dev`              | Start the development server.                               |
| `check --strict`   | Validate settings and content, treating warnings as errors. |
| `check --coverage` | Report translation coverage.                                |
| `build`            | Prerender the site into `build/` by default.                |
| `preview`          | Serve the last production build locally.                    |
| `sync`             | Generate the SvelteKit workspace and types.                 |

#### Extend a site

- Add locales under `[i18n]` and mirror the Markdown paths in `content/<locale>/`.
- Define Comark components in `src/components.ts` or override individual SvelteKit routes in `src/routes/`.
- Keep edits out of `.prophecy/` and `.svelte-kit/`. Prophecy regenerates both directories.

See the [docs example](https://github.com/ekesti/prophecy/tree/main/sites/docs) and the [configuration reference](https://github.com/ekesti/prophecy/blob/main/sites/docs/content/en/reference/index.md).

#### License

[AGPL-3.0-only](https://github.com/ekesti/prophecy/blob/main/LICENSE). The bundled `comark-toml` plugin retains its [MIT license](https://github.com/ekesti/prophecy/blob/main/packages/comark-toml/LICENSE).

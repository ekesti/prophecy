### Prophecy

A zero-code documentation and static site framework (`0.2.0`) built on TOML, Comark Markdown, SvelteKit, and Bun — neutral by default, themeable through an 8-layer CSS cascade, and extensible with split client/server plugins and 11 named layout slots.

#### Highlights

- **Zero-TS progressive authoring** — start single-locale directly under `content/` (`content/index.md`) with only `prophecy.toml` and `@ekesti/prophecy`; add `content/<locale>/` directories only when scaling to BCP 47 i18n.
- **Comark MDC + TOML block props** — typed `+++` frontmatter and component props (`comark-toml`), build-time dual-theme Limn syntax highlighting with code diffs/focus/diagnostics, `::include` partials, `<<<` snippets, `[vars]` interpolation, and 13+ built-in components.
- **Interactive Blueprint schematics & Mermaid** — author live, SSR-complete technical diagrams directly in fenced ` ```blueprint ` blocks with Cosmofi and 7 additional ANSI color themes, style variants (`draft`, `sketch`, `technical`, `minimal`), walkthrough steppers, layers, and fullscreen pan/zoom.
- **Typo-tolerant search, SEO & AI endpoints** — per-locale lazy inverted search (Damerau-Levenshtein typo tolerance, CJK bigrams, code symbols), Schema.org JSON-LD `@graph`, `sitemap.xml`, `robots.txt`, `feed.xml`, `llms.txt`, `llms-full.txt`, per-page `.md` twins, and `Accept: text/markdown` + `Vary: Accept` content negotiation.
- **Layered theming & extensibility** — deterministic 8-layer CSS cascade (`prophecy.ui` through `prophecy.plugins`, `prophecy.brand`, `prophecy.user`), zero-TS `[theme.brand]` presets, split browser/server plugins, and 11 named layout slots.

#### Layout

- [packages/prophecy](packages/prophecy): the `@ekesti/prophecy` CLI, default SvelteKit shell, docs/landing/page layouts, search, SEO/AI routes, and runtime toolkit
- `packages/brand`: Ekesti brand tokens, vector mark helpers, and the `@ekesti/brand/prophecy` (`@layer prophecy.brand`) theme layer
- `packages/plugin-benchmark`: optional benchmark chart, table, and metadata plugin (`@ekesti/prophecy-benchmark`)
- `packages/comark-toml`: TOML frontmatter and block props for Comark, vendored from [caelyreth/comark-toml](https://github.com/caelyreth/comark-toml)
- `sites/ekesti`: the main Ekesti site (dogfooding `@ekesti/brand` and `@ekesti/brand/prophecy`)
- `sites/docs`: the official single-language Prophecy documentation site (landing page, 6 guides, configuration/CLI/components/Blueprint references)

#### Conventions

- **Progressive content layout** — single-locale sites write directly under `content/` (`content/index.md`); add `content/<locale>/` directories only when localizing.
- **Universal `_` infrastructure** — `_data/` (typed TOML data), `_strings.toml` (UI chrome overrides), `_partials/` (reusable `::include` fragments), `_assets/` (shared media), and `_theme.css` (auto-loaded into `@layer prophecy.user`).
- **8-layer CSS cascade** — core styles live in `@layer prophecy.ui` through `@layer prophecy.components`; plugin styles in `@layer prophecy.plugins`; brand packages in `@layer prophecy.brand` (`[theme] brand = "@ekesti/brand/prophecy"` or `[theme.brand]` factory options); site overrides (`content/_theme.css`, `src/theme.css`, or `[theme] css`) always win in `@layer prophecy.user`.

#### Develop

Enter the dev shell with `direnv allow` (or `nix develop`), then:

```sh
bun install
bun run --filter @ekesti/docs dev
```

To scaffold a brand-new standalone site with the CLI:

```sh
prophecy init my-docs --title "My Docs"
```

#### Check

```sh
bun run check
bun run test
bun run lint
bun run fmt
```

#### Release

`bun run build` prepares `packages/prophecy/dist` for npm. The workspace stays private. The distribution includes the Bun and Svelte sources, app shell, JSON schemas, and the vendored `comark-toml`, `@ekesti/blueprint-core`, and `@ekesti/blueprint-svelte` packages with their licenses.

Configure the npm trusted publisher for `@ekesti/prophecy` with GitHub owner `ekesti`, repository `prophecy`, workflow `release.yml`, no environment, and permission to publish. No npm token is needed.

Update the version in `packages/prophecy/package.json`, run `bun install`, and commit the manifest and lockfile. Push a matching `v<version>` tag to run CI, install the packed CLI in a clean directory, build the docs, publish that tarball, and create a GitHub release. Prereleases use `next` instead of `latest`. npm adds provenance automatically for public repositories only.

#### License

[AGPL-3.0-only](LICENSE), except `packages/comark-toml`, which keeps its [MIT license](packages/comark-toml/LICENSE).

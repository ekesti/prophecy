### Prophecy

A zero-code documentation and site framework built on TOML, Comark Markdown, SvelteKit, and Bun — neutral by default, themeable through CSS cascade layers, and extensible with Svelte components and plugins.

#### Layout

- [packages/prophecy](packages/prophecy): the `@ekesti/prophecy` CLI, default SvelteKit shell, docs preset, and runtime toolkit
- `packages/blueprint`: standalone zero-dependency isometric diagram (`Blueprint`) and annotated screenshot (`Shot`) components (`@ekesti/blueprint`, vendored into `@ekesti/prophecy`)
- `packages/brand`: Ekesti brand tokens, vector mark helpers, and the `@ekesti/brand/prophecy` (`@layer prophecy.brand`) theme layer
- `packages/plugin-benchmark`: optional benchmark chart, table, and metadata plugin (`@ekesti/prophecy-benchmark`)
- `packages/comark-toml`: TOML frontmatter and block props for Comark, vendored from [caelyreth/comark-toml](https://github.com/caelyreth/comark-toml)
- `sites/ekesti`: the main Ekesti site (dogfooding `@ekesti/brand` and `@ekesti/brand/prophecy`)
- `sites/docs`: the standalone multilingual documentation showcase

#### Conventions

- **Progressive content layout** — single-locale sites can write directly under `content/` (`content/index.md`); add `content/<locale>/` directories only when localizing.
- **Universal `_` infrastructure** — `_data/` (typed TOML data), `_strings.toml` (UI chrome overrides), `_partials/` (reusable `::include` fragments), and `_theme.css` (auto-loaded into `@layer prophecy.user`).
- **Layered theming** — core styles live in `@layer prophecy.ui` through `@layer prophecy.components`; optional brand packages such as `@ekesti/brand/prophecy` layer cleanly in `@layer prophecy.brand` (`[theme] brand = "@ekesti/brand/prophecy"`); site overrides (`content/_theme.css`, `src/theme.css`, or `[theme] css`) always win in `@layer prophecy.user`.

#### Develop

Enter the dev shell with `direnv allow` (or `nix develop`), then:

```sh
bun install
bun run --filter @ekesti/site dev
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

`bun run build` prepares `packages/prophecy/dist` for npm. The workspace stays private. The distribution includes the Bun and Svelte sources, app shell, JSON schemas, and the vendored `comark-toml` and `@ekesti/blueprint` packages with their licenses.

Configure the npm trusted publisher for `@ekesti/prophecy` with GitHub owner `ekesti`, repository `prophecy`, workflow `release.yml`, no environment, and permission to publish. No npm token is needed.

Update the version in `packages/prophecy/package.json`, run `bun install`, and commit the manifest and lockfile. Push a matching `v<version>` tag to run CI, install the packed CLI in a clean directory, build the docs, publish that tarball, and create a GitHub release. Prereleases use `next` instead of `latest`. npm adds provenance automatically for public repositories only.

#### License

[AGPL-3.0-only](LICENSE), except `packages/comark-toml`, which keeps its [MIT license](packages/comark-toml/LICENSE).

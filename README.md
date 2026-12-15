### Prophecy

The site group framework of Ekesti: the main site, product sites, their docs and every page around them.

#### Layout

- [packages/prophecy](packages/prophecy): the `prophecy` CLI, default site and toolkit
- `packages/comark-toml`: TOML frontmatter and block props for Comark, vendored from [caelyreth/comark-toml](https://github.com/caelyreth/comark-toml)
- `sites/ekesti`: the main Ekesti site
- `sites/docs`: the multilingual documentation example

#### Develop

Enter the dev shell with `direnv allow` (or `nix develop`), then:

```sh
bun install
bun run --filter @ekesti/site dev
```

#### Check

```sh
bun run check
bun run test
bun run lint
bun run fmt
```

#### Release

`bun run build` prepares `packages/prophecy/dist` for npm. The workspace stays private. The distribution includes the Bun and Svelte sources, app shell, JSON schemas, and the local `comark-toml` plugin with its license.

Configure the npm trusted publisher for `@ekesti/prophecy` with GitHub owner `ekesti`, repository `prophecy`, workflow `release.yml`, no environment, and permission to publish. No npm token is needed.

Update the version in `packages/prophecy/package.json`, run `bun install`, and commit the manifest and lockfile. Push a matching `v<version>` tag to run CI, install the packed CLI in a clean directory, build the docs, publish that tarball, and create a GitHub release. Prereleases use `next` instead of `latest`. npm adds provenance automatically for public repositories only.

#### License

[AGPL-3.0-only](LICENSE), except `packages/comark-toml`, which keeps its [MIT license](packages/comark-toml/LICENSE).

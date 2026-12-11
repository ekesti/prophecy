### Prophecy

The site group framework of Ekesti: the main site, product sites, their docs and every page around them.

#### Layout

- `packages/prophecy`: the `prophecy` CLI, default site and toolkit
- `packages/comark-toml`: TOML frontmatter and block props for Comark, vendored from [caelyreth/comark-toml](https://github.com/caelyreth/comark-toml)
- `sites/ekesti`: the main Ekesti site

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

#### License

[AGPL-3.0-only](LICENSE), except `packages/comark-toml`, which keeps its [MIT license](packages/comark-toml/LICENSE).

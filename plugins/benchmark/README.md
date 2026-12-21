## @ppcp/benchmark

Prophecy plugin providing interactive benchmark bar charts (`::benchmark`), linked metric & headroom tables (`::benchmark-table`), and host/run specification cards (`::benchmark-meta`) backed by JSON benchmark datasets.

### Install

```sh
npm install @ppcp/benchmark
```

### Usage

Register `@ppcp/benchmark` in `prophecy.toml`:

```toml
plugins = ["@ppcp/benchmark"]
```

Then embed benchmark components in Markdown:

```md
::benchmark
+++
source = "benchmarks/gui-bench.json"
highlight = "etch"
+++
::

::benchmark-table
+++
source = "benchmarks/gui-bench.json"
section = "metrics"
+++
::

::benchmark-meta
+++
source = "benchmarks/gui-bench.json"
+++
::
```

### Entrypoints

- `@ppcp/benchmark` — default `benchmark` plugin, Svelte 5 components (`Benchmark`, `BenchmarkTable`, `BenchmarkMeta`), and `loadPageBenchmarks`
- `@ppcp/benchmark/client` — browser-safe `client` plugin, Svelte 5 components, and `setBenchmarkContext` (zero Node.js imports)
- `@ppcp/benchmark/server` — server-only `server` plugin and `loadPageBenchmarks`

### License

Copyright © 2026 Yu (Ekesti Labs)

Licensed under the [AGPL-3.0-only](./LICENSE) license.

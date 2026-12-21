## @ppcp/benchmark

Prophecy plugin providing interactive benchmark bar charts (`::benchmark`), linked metric & headroom tables (`::benchmark-table`), and host/run specification cards (`::benchmark-meta`) backed by JSON benchmark datasets.

### Install

```sh
npm install @ppcp/benchmark
```

### Usage

Register `@ppcp/benchmark` in `prophecy.toml`:

```toml
[[plugins]]
use = "@ppcp/benchmark"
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

- `@ppcp/benchmark` — full plugin object (`benchmarkPlugin`), components, state helpers, and server dataset loader
- `@ppcp/benchmark/client` — browser-safe client plugin (`benchmarkClientPlugin`) and Svelte 5 components with zero Node.js imports
- `@ppcp/benchmark/server` — server-only dataset loader (`benchmarkServerPlugin`, `loadPageBenchmarks`, `resolveBenchmarkPath`)

### License

Copyright © 2026 Yu (Ekesti Labs)

Licensed under the [AGPL-3.0-only](./LICENSE) license.

<!--
  @component
  `::benchmark-meta` — hairline blueprint-style specification card showing
  the benchmark host, run configuration, links, and framework versions
  read from a benchmark JSON dataset (`source = "benchmarks/gui-bench.json"`).
  Reads datasets from Prophecy's benchmark/pageData context or directly
  from the `data` / `dataset` prop.
-->
<script lang="ts">
  import {
    framework_label,
    resolve_series_color,
    type BenchmarkColorMap,
    type BenchmarkDataset,
  } from './model'
  import {
    get_benchmark_context,
    resolve_benchmark_dataset,
    type BenchmarkDirectData,
  } from './state.svelte'

  export interface Props {
    readonly source?: string
    readonly data?: BenchmarkDirectData
    readonly dataset?: BenchmarkDataset
    readonly colors?: BenchmarkColorMap
    readonly class?: string
  }

  let {
    source = '',
    data: dataProp,
    dataset,
    colors,
    class: className = '',
  }: Props = $props()

  const ctx = get_benchmark_context()
  const data = $derived(
    resolve_benchmark_dataset(source, dataProp ?? dataset, ctx),
  )
  const run = $derived(data?.run)

  function format_display(
    r: NonNullable<BenchmarkDataset['run']>,
  ): string | undefined {
    if (!r.output || !r.hz) return undefined
    return `${r.output.width}×${r.output.height} @ ${r.hz} Hz`
  }

  function format_effort(
    effort: Readonly<Record<string, number>> | undefined,
  ): string | undefined {
    if (!effort) return undefined
    return Object.entries(effort)
      .map(([k, v]) => `${k}=${v}`)
      .join(', ')
  }

  function host_specs(
    h: NonNullable<BenchmarkDataset['run']>['host'],
  ): [string, string | undefined][] {
    if (!h) return []
    const os = [h.os, h.kernel].filter(Boolean).join(' · ')

    return [
      ['CPU', h.cpu],
      ['GPU', h.gpu],
      ['Memory', h.memory],
      ['OS', os || undefined],
      ['Governor', h.governor],
    ]
  }

  function build_specs(
    r: NonNullable<BenchmarkDataset['run']>,
  ): { label: string; value: string }[] {
    const pairs: [string, string | undefined][] = [
      ['Run ID', r.id],
      ['Date', r.started?.slice(0, 10)],
      ['Display', format_display(r)],
      ['Scenarios', r.scenario],
      ...host_specs(r.host),
      ['Effort', format_effort(r.effort)],
    ]

    return pairs
      .filter((pair): pair is [string, string] => Boolean(pair[1]))
      .map(([label, value]) => ({ label, value }))
  }

  const specs = $derived(run ? build_specs(run) : [])

  const versions = $derived.by(() => {
    if (!data || !run?.framework_versions) return []
    return data.frameworks
      .filter((fw) => run.framework_versions?.[fw])
      .map((fw) => {
        const entry = run.framework_versions![fw]!

        return {
          fw,
          label: framework_label(data, fw),
          version: entry.version,
          source: entry.source,
          color: resolve_series_color(fw, colors),
        }
      })
  })
</script>

{#if data && run}
  <div class="p-benchmark-meta {className}" data-wide="">
    {#if specs.length > 0}
      <dl class="p-bm-specs">
        {#each specs as spec (spec.label)}
          <div class="p-bm-spec">
            <dt>{spec.label}</dt>
            <dd>{spec.value}</dd>
          </div>
        {/each}
      </dl>
    {/if}

    {#if versions.length > 0}
      <div class="p-bm-versions">
        <p class="p-bm-subhead">Framework versions</p>
        <ul class="p-bm-version-list">
          {#each versions as item (item.fw)}
            <li
              class:is-colored={Boolean(item.color)}
              style:--bm-color={item.color}
            >
              <span class="p-bm-v-name">{item.label}</span>
              <code class="p-bm-v-ver">{item.version}</code>
              {#if item.source}
                <span class="p-bm-v-src">{item.source}</span>
              {/if}
            </li>
          {/each}
        </ul>
      </div>
    {/if}
  </div>
{/if}

<style>
  .p-benchmark-meta {
    container-type: inline-size;
    display: flex;
    flex-direction: column;
    overflow: hidden;
    border: 1px solid var(--p-border);
    border-radius: 10px;
    background: var(--p-bg);
  }

  .p-bm-specs {
    display: grid;
    grid-template-columns: repeat(2, minmax(0, 1fr));
    gap: 1px;
    margin: 0;
    background: var(--p-border);
  }

  .p-bm-spec {
    display: flex;
    flex-direction: column;
    gap: 0.2rem;
    padding: 0.875rem 1.125rem;
    background: var(--p-bg);
  }

  .p-bm-spec dt {
    color: var(--p-fg-subtle);
    font-family: var(--p-font-mono);
    font-size: 0.6875rem;
    font-weight: 600;
    letter-spacing: 0.05em;
    text-transform: uppercase;
  }

  .p-bm-spec dd {
    margin: 0;
    color: var(--p-fg);
    font-family: var(--p-font-mono);
    font-size: 0.8125rem;
    line-height: 1.45;
  }

  .p-bm-versions {
    padding: 1rem 1.125rem;
    border-top: 1px solid var(--p-border);
  }

  .p-bm-subhead {
    margin: 0 0 0.625rem;
    color: var(--p-fg-subtle);
    font-family: var(--p-font-mono);
    font-size: 0.6875rem;
    font-weight: 600;
    letter-spacing: 0.05em;
    text-transform: uppercase;
  }

  .p-bm-version-list {
    display: grid;
    grid-template-columns: repeat(2, minmax(0, 1fr));
    gap: 0.375rem 1.5rem;
    margin: 0;
    padding: 0;
    list-style: none;
  }

  .p-bm-version-list li {
    display: flex;
    flex-wrap: wrap;
    align-items: baseline;
    gap: 0.375rem 0.5rem;
    font-size: 0.8125rem;
  }

  .p-bm-v-name {
    color: var(--p-fg);
    font-family: var(--p-font-mono);
    font-weight: 550;
  }

  .p-bm-version-list li.is-colored .p-bm-v-name {
    color: var(--bm-color);
    font-weight: 650;
  }

  .p-bm-v-ver {
    padding: 0.05em 0.35em;
    border-radius: 3px;
    background: var(--p-surface);
    color: var(--p-fg);
    font-family: var(--p-font-mono);
    font-size: 0.75rem;
  }

  .p-bm-v-src {
    color: var(--p-fg-subtle);
    font-size: 0.75rem;
  }

  @container (width < 44rem) {
    .p-bm-specs,
    .p-bm-version-list {
      grid-template-columns: minmax(0, 1fr);
    }
  }
</style>

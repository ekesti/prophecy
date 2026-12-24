<!--
  @component
  `::benchmark-table` — responsive grouped metric table linked to the same
  reactive benchmark state as `::benchmark` for the active `source`.
  Supports `section = "metrics"` (default) and `section = "headroom"`.
  Reads datasets from Prophecy's benchmark/pageData context or directly
  from the `data` / `dataset` prop.
-->
<script lang="ts">
  import {
    default_size_key,
    format_value,
    framework_label,
    group_order,
    metric_extremes,
    resolve_series_color,
    type BenchmarkColorMap,
    type BenchmarkDataset,
    type BenchmarkMetric,
    type BenchmarkTableSpec,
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
    readonly section?: 'metrics' | 'headroom'
    readonly table?: string
    readonly colors?: BenchmarkColorMap
    readonly default_size?: string
    readonly class?: string
  }

  let {
    source = '',
    data: dataProp,
    dataset,
    section = 'metrics',
    table: tableId,
    colors,
    default_size,
    class: className = '',
  }: Props = $props()

  const ctx = get_benchmark_context()
  const data = $derived(
    resolve_benchmark_dataset(source, dataProp ?? dataset, ctx),
  )

  const view = $derived(
    ctx
      ? ctx.getState(source, default_size)
      : {
          size: data
            ? default_size_key(data, default_size)
            : (default_size ?? ''),
          scale: 'linear' as const,
        },
  )

  const activeSize = $derived(
    data?.sizes[view.size]
      ? view.size
      : data
        ? default_size_key(data, default_size)
        : '',
  )
  const sizeSpec = $derived(data?.sizes[activeSize])

  interface _RenderedTable {
    readonly id: string
    readonly title?: string
    readonly lead?: string
    readonly metrics: readonly BenchmarkMetric[]
    readonly values: Readonly<Record<string, readonly (number | null)[]>>
  }

  function build_headroom_tables(
    specs: readonly BenchmarkTableSpec[],
    vals: Readonly<Record<string, readonly (number | null)[]>>,
  ): _RenderedTable[] {
    const filtered = tableId ? specs.filter((t) => t.id === tableId) : specs

    return filtered
      .map((spec) => ({
        id: spec.id,
        title: spec.title,
        lead: spec.lead,
        metrics: spec.metrics.filter((m) =>
          (vals[m.id] ?? []).some((v) => v !== null),
        ),
        values: vals,
      }))
      .filter((item) => item.metrics.length > 0)
  }

  function tables_for(
    d: BenchmarkDataset,
    spec: NonNullable<BenchmarkDataset['sizes'][string]>,
  ): _RenderedTable[] {
    if (section === 'headroom') {
      return build_headroom_tables(
        d.headroom_tables ?? [],
        spec.headroom ?? {},
      )
    }
    return [{ id: 'metrics', metrics: d.metrics, values: spec.values }]
  }

  const tables = $derived(
    data && sizeSpec ? tables_for(data, sizeSpec) : [],
  )
</script>

{#if data && tables.length > 0}
  <div class="p-benchmark-table {className}" data-wide="">
    {#each tables as item (item.id)}
      {@const groups = group_order(item.metrics)}
      {@const extremes = new Map(
        item.metrics.map((m) => [
          m.id,
          metric_extremes(item.values[m.id] ?? [], m.better),
        ]),
      )}
      <div
        class="p-bt-block"
        id={item.id === 'metrics' ? undefined : item.id}
      >
        {#if item.title}
          <h3 class="p-bt-title">{item.title}</h3>
        {/if}
        {#if item.lead}
          <p class="p-bt-lead">{item.lead}</p>
        {/if}
        <div class="p-bt-wrap p-thin-scroll">
          <table class="p-bt-table">
            <thead>
              <tr class="p-bt-groups">
                <th class="p-bt-sticky"></th>
                {#each groups as group (group)}
                  <th
                    class="p-bt-group-cell"
                    colspan={
                      item.metrics.filter((m) => m.group === group).length
                    }
                  >
                    {group}
                  </th>
                {/each}
              </tr>
              <tr>
                <th class="p-bt-sticky p-bt-fw-head">Framework</th>
                {#each item.metrics as metric, idx (metric.id)}
                  {@const isStart =
                    idx === 0 ||
                    item.metrics[idx - 1]?.group !== metric.group}
                  <th
                    class:is-start={isStart}
                    title="{metric.label}: {metric.unit}, {metric.better} is better"
                  >
                    <span class="p-bt-col-label">
                      {metric.short ?? metric.label}
                    </span>
                    <span class="p-bt-unit">
                      {metric.unit}
                      {metric.better === 'lower' ? '↓' : '↑'}
                    </span>
                  </th>
                {/each}
              </tr>
            </thead>
            <tbody>
              {#each data.frameworks as fw, rowIdx (fw)}
                {@const color = resolve_series_color(fw, colors)}
                <tr>
                  <td
                    class="p-bt-sticky p-bt-fw"
                    class:is-colored={Boolean(color)}
                    style:--bm-color={color}
                  >
                    <span class="p-bt-fw-inner">
                      {#if color}
                        <i class="p-bt-dot" aria-hidden="true"></i>
                      {/if}
                      {framework_label(data, fw)}
                    </span>
                  </td>
                  {#each item.metrics as metric, idx (metric.id)}
                    {@const isStart =
                      idx === 0 ||
                      item.metrics[idx - 1]?.group !== metric.group}
                    {@const val = item.values[metric.id]?.[rowIdx] ?? null}
                    {@const [best, worst] = extremes.get(metric.id) ?? [
                      null,
                      null,
                    ]}
                    {@const isBest =
                      val !== null && best !== worst && val === best}
                    {@const isWorst =
                      val !== null && best !== worst && val === worst}
                    <td
                      class="p-bt-num"
                      class:is-start={isStart}
                      class:is-best={isBest}
                      class:is-worst={isWorst}
                    >
                      {val === null ? '—' : format_value(val)}
                    </td>
                  {/each}
                </tr>
              {/each}
            </tbody>
          </table>
        </div>
      </div>
    {/each}
  </div>
{/if}

<style>
  .p-benchmark-table {
    display: flex;
    flex-direction: column;
    gap: 2rem;
    min-width: 0;
  }

  .p-bt-block {
    display: flex;
    flex-direction: column;
    gap: 0.5rem;
    min-width: 0;
  }

  .p-bt-title {
    margin: 0;
    color: var(--p-fg);
    font-family: var(--p-font-display);
    font-size: 1.0625rem;
    font-weight: 620;
    letter-spacing: -0.015em;
  }

  .p-bt-lead {
    margin: 0;
    color: var(--p-fg-muted);
    font-size: var(--p-text-sm);
    line-height: 1.5;
  }

  .p-bt-wrap {
    overflow-x: auto;
    border: 1px solid var(--p-border);
    border-radius: 10px;
    background: var(--p-bg);
  }

  .p-bt-table {
    width: 100%;
    border-collapse: collapse;
    font-size: 0.8125rem;
    font-variant-numeric: tabular-nums;
    white-space: nowrap;
  }

  .p-bt-table th,
  .p-bt-table td {
    padding: 0.5rem 0.75rem;
    border-bottom: 1px solid var(--p-border);
    text-align: right;
    vertical-align: middle;
  }

  .p-bt-table tbody tr:last-child td {
    border-bottom: 0;
  }

  .p-bt-sticky {
    position: sticky;
    left: 0;
    z-index: 1;
    background: var(--p-bg);
    text-align: left !important;
  }

  .p-bt-groups th {
    padding-block: 0.45rem;
    background: var(--p-surface);
    color: var(--p-fg-subtle);
    font-family: var(--p-font-mono);
    font-size: 0.6875rem;
    font-weight: 600;
    letter-spacing: 0.05em;
    text-transform: uppercase;
  }

  .p-bt-groups th.p-bt-sticky {
    background: var(--p-surface);
  }

  .p-bt-group-cell {
    text-align: left !important;
    border-left: 1px solid var(--p-border);
  }

  .p-bt-fw-head {
    color: var(--p-fg-muted);
    font-family: var(--p-font-mono);
    font-size: 0.6875rem;
    font-weight: 600;
    letter-spacing: 0.04em;
    text-transform: uppercase;
    border-bottom-color: var(--p-border-strong) !important;
  }

  thead tr:last-child th {
    border-bottom-color: var(--p-border-strong);
    color: var(--p-fg-muted);
    font-weight: 550;
  }

  .p-bt-col-label {
    display: block;
    line-height: 1.25;
  }

  .p-bt-unit {
    display: block;
    color: var(--p-fg-subtle);
    font-family: var(--p-font-mono);
    font-size: 0.6875rem;
    font-weight: 400;
    line-height: 1.3;
  }

  .is-start {
    border-left: 1px solid var(--p-border);
  }

  .p-bt-fw {
    font-family: var(--p-font-mono);
    font-weight: 500;
    color: var(--p-fg);
  }

  .p-bt-fw-inner {
    display: inline-flex;
    align-items: center;
    gap: 0.45rem;
  }

  .p-bt-dot {
    display: inline-block;
    flex: none;
    width: 7px;
    height: 7px;
    border-radius: 2px;
    background: var(--bm-color);
  }

  .p-bt-fw.is-colored {
    color: var(--bm-color);
    font-weight: 650;
    box-shadow: inset 2px 0 0 var(--bm-color);
  }

  .p-bt-num {
    font-family: var(--p-font-mono);
    color: var(--p-body);
  }

  td.is-best {
    color: var(--p-tone-tip);
    background: color-mix(in oklab, var(--p-tone-tip) 10%, transparent);
    font-weight: 650;
  }

  td.is-worst {
    color: var(--p-tone-caution);
    background: color-mix(in oklab, var(--p-tone-caution) 8%, transparent);
  }

  tbody tr:hover td {
    background-image: linear-gradient(
      color-mix(in oklab, var(--p-fg) 4%, transparent),
      color-mix(in oklab, var(--p-fg) 4%, transparent)
    );
  }
</style>

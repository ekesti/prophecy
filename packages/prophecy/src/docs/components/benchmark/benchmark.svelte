<!--
  @component
  `::benchmark` — interactive, SSR-complete benchmark bar-chart explorer
  backed by a JSON dataset (`source = "benchmarks/gui-bench.json"`).
  Styled to match `::blueprint` and `::directory`: hairline-ruled cells,
  dotted SVG grid lines, monospace tabular values, and Ekesti's vermilion
  accent for the highlighted series.
-->
<script lang="ts">
  import {
    build_bar_rows,
    build_verdict_segments,
    default_size_key,
    framework_label,
    group_order,
    normalize_list,
    resolve_compare_list,
    resolve_series_color,
    type BenchmarkColorMap,
    type BenchmarkDataset,
    type BenchmarkScale,
  } from './model.ts'
  import { get_benchmark_context } from './state.svelte.ts'

  interface Props {
    readonly source: string
    readonly dataset?: BenchmarkDataset
    readonly highlight?: string | readonly string[]
    readonly compare?: string | readonly string[]
    readonly colors?: BenchmarkColorMap
    readonly details?: string
    readonly groups?: readonly string[]
    readonly default_size?: string
    readonly default_scale?: BenchmarkScale
    readonly controls?: boolean
    readonly verdict?: boolean
    readonly charts?: boolean
    readonly class?: string
  }

  let {
    source,
    dataset,
    highlight,
    compare,
    colors,
    details,
    groups: filterGroups,
    default_size,
    default_scale = 'linear',
    controls = true,
    verdict = true,
    charts = true,
    class: className = '',
  }: Props = $props()

  const ctx = get_benchmark_context()
  const data = $derived(dataset ?? ctx?.getDataset(source))
  const highlightList = $derived(normalize_list(highlight))
  const compareList = $derived(
    data ? resolve_compare_list(data, compare) : normalize_list(compare),
  )

  const view = $derived(
    ctx
      ? ctx.getState(source, default_size, default_scale)
      : {
          size: data
            ? default_size_key(data, default_size)
            : (default_size ?? ''),
          scale: default_scale,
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
  const sizeEntries = $derived(data ? Object.entries(data.sizes) : [])

  const verdictLines = $derived(
    data && verdict && activeSize
      ? build_verdict_segments(
          data,
          activeSize,
          highlightList,
          compareList,
          colors,
        )
      : [],
  )

  const visibleGroups = $derived.by(() => {
    if (!data) return []
    const all = group_order(data.metrics)

    if (!filterGroups || filterGroups.length === 0) return all
    return all.filter((g) => filterGroups.includes(g))
  })

  const CHART_W = 340
  const LABEL_W = 82
  const VALUE_W = 50
  const PLOT_W = CHART_W - LABEL_W - VALUE_W
  const ROW_H = 19
  const BAR_H = 11
  const TICKS = [0.25, 0.5, 0.75, 1] as const

  function build_legend_items(
    d: BenchmarkDataset,
  ): { label: string; color?: string }[] {
    const items: { label: string; color?: string }[] = []

    if (colors) {
      for (const fw of Object.keys(colors)) {
        const color = resolve_series_color(fw, colors)

        if (color && d.frameworks.includes(fw)) {
          items.push({ label: framework_label(d, fw), color })
        }
      }
    }
    items.push({ label: 'other' })
    return items
  }

  const legendItems = $derived(data ? build_legend_items(data) : [])
  const noteHref = $derived(details ?? sizeSpec?.diagnostic)
</script>

{#if data && sizeSpec}
  <section class="p-benchmark {className}" aria-label="Benchmark results">
    {#if controls}
      <div class="p-bm-bar">
        <div class="p-bm-group">
          <span class="p-bm-label" id="p-bm-size-label">Rows</span>
          <div
            class="p-bm-seg"
            role="radiogroup"
            aria-labelledby="p-bm-size-label"
          >
            {#each sizeEntries as [key, spec] (key)}
              <button
                type="button"
                role="radio"
                class="p-bm-btn"
                class:is-active={key === activeSize}
                aria-checked={key === activeSize}
                title={spec.label}
                onclick={() => ctx?.setSize(source, key, default_scale)}
              >
                {spec.tab ?? spec.short}
              </button>
            {/each}
          </div>
        </div>

        <div class="p-bm-group">
          <span class="p-bm-label" id="p-bm-scale-label">Scale</span>
          <div
            class="p-bm-seg"
            role="radiogroup"
            aria-labelledby="p-bm-scale-label"
          >
            <button
              type="button"
              role="radio"
              class="p-bm-btn"
              class:is-active={view.scale === 'linear'}
              aria-checked={view.scale === 'linear'}
              onclick={() => ctx?.setScale(source, 'linear', default_size)}
            >
              Linear
            </button>
            <button
              type="button"
              role="radio"
              class="p-bm-btn"
              class:is-active={view.scale === 'log'}
              aria-checked={view.scale === 'log'}
              onclick={() => ctx?.setScale(source, 'log', default_size)}
            >
              Log
            </button>
          </div>
        </div>

        {#if legendItems.length > 0}
          <div class="p-bm-legend" aria-label="Series legend">
            {#each legendItems as item (item.label)}
              <span class="p-bm-legend-item">
                <i
                  class="p-bm-swatch"
                  style:background={item.color}
                  aria-hidden="true"
                ></i>
                {item.label}
              </span>
            {/each}
          </div>
        {/if}
      </div>
    {/if}

    {#if verdict && (verdictLines.length > 0 || sizeSpec.note)}
      <div class="p-bm-summary">
        {#if verdictLines.length > 0}
          <p class="p-bm-verdict">
            {#each verdictLines as line, lineIdx (lineIdx)}{#if lineIdx > 0}{' '}{/if}{#each line as seg, segIdx (segIdx)}{#if seg.kind === 'fw'}<span
                    class="p-bm-v-fw"
                    class:is-colored={Boolean(seg.color)}
                    style:--bm-color={seg.color}>{seg.text}</span
                  >{:else if seg.kind === 'stat'}<strong class="p-bm-v-stat"
                    >{seg.text}</strong
                  >{:else if seg.kind === 'size'}<span class="p-bm-v-size"
                    >{seg.text}</span
                  >{:else}{seg.text}{/if}{/each}{/each}
          </p>
        {/if}
        {#if sizeSpec.note}
          <p class="p-bm-note">
            <span class="p-bm-note-tag">{sizeSpec.label}</span>
            <span>{sizeSpec.note}</span>
            {#if noteHref}
              <a class="p-bm-note-link" href={noteHref}>Details ↓</a>
            {/if}
          </p>
        {/if}
      </div>
    {/if}

    {#if charts}
      <div class="p-bm-groups">
        {#each visibleGroups as group (group)}
          {@const metrics = data.metrics.filter((m) => m.group === group)}
          {@const cols = metrics.length <= 4 ? metrics.length : 3}
          <div class="p-bm-section">
            <h3 class="p-bm-group-title">{group}</h3>
            <div class="p-bm-grid" style:--bm-cols={cols}>
              {#each metrics as metric (metric.id)}
                {@const built = build_bar_rows(
                  data,
                  activeSize,
                  metric,
                  highlightList,
                  compareList,
                  view.scale,
                  PLOT_W,
                  colors,
                )}
                {@const height = built.rows.length * ROW_H + 6}
                <article class="p-bm-card" id="m-{metric.id}">
                  <header class="p-bm-card-head">
                    <h4 class="p-bm-card-title">{metric.label}</h4>
                    <span class="p-bm-card-meta">
                      {metric.unit} · {metric.better === 'lower'
                        ? '↓ lower'
                        : '↑ higher'}{built.log ? ' · log' : ''}
                    </span>
                  </header>
                  {#if metric.note}
                    <p class="p-bm-card-note">{metric.note}</p>
                  {/if}
                  <svg
                    class="p-bm-svg"
                    viewBox="0 0 {CHART_W} {height}"
                    role="img"
                    aria-label="{metric.label} ({metric.unit}, {metric.better} is better): {built.rows
                      .map((r) => `${r.label} ${r.formatted}`)
                      .join(', ')}"
                  >
                    <g class="p-bm-gridlines" aria-hidden="true">
                      {#each TICKS as tick (tick)}
                        <line
                          x1={LABEL_W + PLOT_W * tick}
                          x2={LABEL_W + PLOT_W * tick}
                          y1={2}
                          y2={height - 2}
                        />
                      {/each}
                    </g>
                    {#each built.rows as row, index (row.fw)}
                      {@const y = index * ROW_H + 3}
                      {@const mid = y + ROW_H / 2}
                      <g
                        class="p-bm-row"
                        class:is-colored={Boolean(row.color)}
                        class:is-culled={row.culled}
                        style:--bm-color={row.color}
                      >
                        <title
                          >{row.label}: {row.value === null
                            ? 'skipped'
                            : `${row.formatted} ${metric.unit}`}{row.culled
                            ? ' (culled)'
                            : ''}{row.noisy ? ' (noisy)' : ''}</title
                        >
                        <rect
                          class="p-bm-row-hit"
                          x="0"
                          {y}
                          width={CHART_W}
                          height={ROW_H}
                          rx="2"
                        />
                        <text
                          class="p-bm-name"
                          x={LABEL_W - 8}
                          y={mid}
                          text-anchor="end"
                          dominant-baseline="central"
                        >
                          {row.label}
                        </text>
                        {#if row.value === null}
                          <text
                            class="p-bm-skipped"
                            x={LABEL_W + 6}
                            y={mid}
                            dominant-baseline="central"
                          >
                            skipped
                          </text>
                        {:else}
                          {#if row.width > 0}
                            <rect
                              class="p-bm-bar-rect"
                              x={LABEL_W}
                              y={mid - BAR_H / 2}
                              width={row.width}
                              height={BAR_H}
                              rx="1.5"
                            />
                          {/if}
                          <text
                            class="p-bm-val"
                            x={LABEL_W + row.width + 6}
                            y={mid}
                            dominant-baseline="central"
                          >
                            {row.formatted}
                          </text>
                        {/if}
                      </g>
                    {/each}
                    <line
                      class="p-bm-axis"
                      x1={LABEL_W}
                      x2={LABEL_W}
                      y1={2}
                      y2={height - 2}
                    />
                  </svg>
                </article>
              {/each}
            </div>
          </div>
        {/each}
      </div>
    {/if}
  </section>
{:else}
  <p class="p-bm-missing">
    Benchmark data not found: <code>{source}</code>
  </p>
{/if}

<style>
  .p-benchmark {
    display: flex;
    flex-direction: column;
    gap: 1rem;
    min-width: 0;
  }

  .p-bm-bar {
    display: flex;
    flex-wrap: wrap;
    align-items: center;
    gap: 0.5rem 1.25rem;
    padding-block: 0.625rem;
    border-block: 1px dashed var(--p-border-strong);
  }

  .p-bm-group {
    display: inline-flex;
    flex-wrap: wrap;
    align-items: center;
    gap: 0.625rem;
  }

  .p-bm-label {
    color: var(--p-fg-subtle);
    font-family: var(--p-font-mono);
    font-size: 0.75rem;
    font-weight: 500;
    letter-spacing: 0.04em;
    text-transform: uppercase;
  }

  .p-bm-seg {
    display: inline-flex;
    flex-wrap: wrap;
    border: 1px solid var(--p-border-strong);
    border-radius: var(--p-key-radius);
    background: var(--p-bg);
    overflow: hidden;
  }

  .p-bm-btn {
    height: 1.875rem;
    padding-inline: 0.6875rem;
    border: 0;
    border-right: 1px solid var(--p-border);
    background: transparent;
    color: var(--p-fg-muted);
    font-family: var(--p-font-mono);
    font-size: 0.75rem;
    font-weight: 500;
    font-variant-numeric: tabular-nums;
    white-space: nowrap;
    cursor: pointer;
    transition:
      color var(--p-dur) var(--p-ease),
      background-color var(--p-dur) var(--p-ease);
  }

  .p-bm-btn:last-child {
    border-right: 0;
  }

  .p-bm-btn:hover,
  .p-bm-btn:focus-visible {
    color: var(--p-fg);
    background: var(--p-hover, var(--p-surface));
  }

  .p-bm-btn.is-active {
    background: var(--p-key-active-bg);
    color: var(--p-key-active-fg);
  }

  .p-bm-legend {
    display: inline-flex;
    flex-wrap: wrap;
    align-items: center;
    gap: 0.5rem 1rem;
    margin-left: auto;
    color: var(--p-fg-muted);
    font-family: var(--p-font-mono);
    font-size: 0.75rem;
  }

  .p-bm-legend-item {
    display: inline-flex;
    align-items: center;
    gap: 0.375rem;
    white-space: nowrap;
  }

  .p-bm-swatch {
    display: inline-block;
    width: 10px;
    height: 10px;
    border-radius: 2px;
    background: color-mix(in oklab, var(--p-fg) 22%, transparent);
  }

  .p-bm-summary {
    display: flex;
    flex-direction: column;
    gap: 0.5rem;
  }

  .p-bm-verdict {
    margin: 0;
    color: var(--p-body);
    font-size: 0.9375rem;
    line-height: 1.6;
    font-weight: 450;
    text-wrap: pretty;
  }

  .p-bm-v-size {
    color: var(--p-fg);
    font-family: var(--p-font-mono);
    font-size: 0.875em;
    font-weight: 600;
    font-variant-numeric: tabular-nums;
  }

  .p-bm-v-stat {
    color: var(--p-fg);
    font-family: var(--p-font-mono);
    font-size: 0.875em;
    font-weight: 650;
    font-variant-numeric: tabular-nums;
    padding: 0.04em 0.3em;
    border-radius: 4px;
    background: var(--p-surface-2);
  }

  .p-bm-v-fw {
    color: var(--p-fg);
    font-family: var(--p-font-mono);
    font-size: 0.9em;
    font-weight: 650;
  }

  .p-bm-v-fw.is-colored {
    padding: 0.04em 0.34em;
    border-radius: 4px;
    color: var(--bm-color);
    background: color-mix(in oklab, var(--bm-color) 13%, transparent);
  }

  .p-bm-note {
    display: flex;
    flex-wrap: wrap;
    align-items: baseline;
    gap: 0.375rem 0.625rem;
    margin: 0;
    color: var(--p-fg-muted);
    font-size: var(--p-text-sm);
    line-height: 1.5;
  }

  .p-bm-note-tag {
    padding: 0.1em 0.45em;
    border-radius: 3px;
    background: var(--p-surface-2);
    color: var(--p-fg);
    font-family: var(--p-font-mono);
    font-size: 0.75rem;
    font-weight: 500;
    white-space: nowrap;
  }

  .p-bm-note-link {
    color: var(--p-accent);
    font-weight: 550;
    text-decoration: underline;
    text-underline-offset: 0.2em;
    white-space: nowrap;
  }

  .p-bm-groups {
    display: flex;
    flex-direction: column;
    gap: 1.25rem;
  }

  .p-bm-section {
    display: flex;
    flex-direction: column;
    gap: 0.5rem;
    min-width: 0;
  }

  .p-bm-group-title {
    margin: 0;
    color: var(--p-fg);
    font-family: var(--p-font-mono);
    font-size: 0.75rem;
    font-weight: 600;
    letter-spacing: 0.06em;
    text-transform: uppercase;
  }

  .p-bm-grid {
    display: grid;
    grid-template-columns: repeat(var(--bm-cols, 3), minmax(0, 1fr));
    gap: 1px;
    overflow: hidden;
    border: 1px solid var(--p-border);
    border-radius: 10px;
    background: var(--p-border);
  }

  .p-bm-card {
    display: flex;
    flex-direction: column;
    gap: 0.35rem;
    min-width: 0;
    padding: 0.75rem 0.875rem 0.625rem;
    background: var(--p-bg);
  }

  .p-bm-card-head {
    display: flex;
    flex-direction: column;
    gap: 0.125rem;
  }

  .p-bm-card-title {
    margin: 0;
    color: var(--p-fg);
    font-family: var(--p-font-display);
    font-size: 0.9375rem;
    font-weight: 620;
    letter-spacing: -0.015em;
    line-height: 1.3;
  }

  .p-bm-card-meta {
    color: var(--p-fg-subtle);
    font-family: var(--p-font-mono);
    font-size: 0.6875rem;
    font-variant-numeric: tabular-nums;
  }

  .p-bm-card-note {
    margin: 0;
    color: var(--p-fg-muted);
    font-size: 0.75rem;
    line-height: 1.45;
  }

  .p-bm-svg {
    display: block;
    width: 100%;
    height: auto;
    margin-top: 0.25rem;
    overflow: visible;
  }

  .p-bm-gridlines line {
    stroke: var(--p-border);
    stroke-width: 0.75;
    stroke-dasharray: 2 3;
  }

  .p-bm-axis {
    stroke: var(--p-border-strong);
    stroke-width: 1;
  }

  .p-bm-row-hit {
    fill: transparent;
    transition: fill 120ms var(--p-ease);
  }

  .p-bm-row:hover .p-bm-row-hit {
    fill: color-mix(in oklab, var(--p-fg) 5%, transparent);
  }

  .p-bm-name {
    fill: var(--p-fg-muted);
    font-family: var(--p-font-mono);
    font-size: 10.5px;
    font-weight: 450;
  }

  .p-bm-bar-rect {
    fill: color-mix(in oklab, var(--p-fg) 22%, transparent);
  }

  .p-bm-val {
    fill: var(--p-fg-muted);
    font-family: var(--p-font-mono);
    font-size: 10px;
    font-variant-numeric: tabular-nums;
  }

  .p-bm-skipped {
    fill: var(--p-fg-subtle);
    font-family: var(--p-font-mono);
    font-size: 9.5px;
    font-style: italic;
  }

  .p-bm-row.is-colored .p-bm-name {
    fill: var(--p-fg);
    font-weight: 650;
  }

  .p-bm-row.is-colored .p-bm-bar-rect {
    fill: var(--bm-color);
  }

  .p-bm-row.is-colored .p-bm-val {
    fill: var(--bm-color);
    font-weight: 600;
  }

  .p-bm-row.is-culled .p-bm-bar-rect {
    fill-opacity: 0.72;
  }

  .p-bm-missing {
    padding: 0.875rem 1rem;
    border: 1px dashed var(--p-border-strong);
    border-radius: var(--p-radius-sm);
    color: var(--p-fg-muted);
    font-size: var(--p-text-sm);
  }

  @container article (width < 58rem) {
    .p-bm-grid {
      grid-template-columns: repeat(2, minmax(0, 1fr));
    }

    .p-bm-legend {
      margin-left: 0;
    }
  }

  @container article (width < 36rem) {
    .p-bm-bar {
      gap: 0.625rem 1rem;
    }

    .p-bm-group {
      max-width: 100%;
    }

    .p-bm-seg {
      flex-wrap: nowrap;
      max-width: 100%;
      overflow-x: auto;
      scrollbar-width: none;
    }

    .p-bm-btn {
      flex: 0 0 auto;
      padding-inline: 0.5625rem;
    }

    .p-bm-card {
      padding: 0.625rem 0.75rem;
    }

    .p-bm-grid {
      grid-template-columns: minmax(0, 1fr);
    }
  }
</style>

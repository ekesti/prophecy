<!--
  @component
  The frame card, set in the K's negative space (56 × 112 units), paper
  printed in ink: a kicker, the frame's number, its name and a note at the
  top; a gauge of the reel's frames and the stock at the foot. Its lines
  roll when the frame changes.
-->
<script lang="ts">
  import type { Frame } from './frames.ts'
  import Slot from './slot.svelte'

  interface Props {
    frames: readonly Frame[]
    /**
     * The frame named: the page's own, or the one in the gate in the index.
     */
    shown: Frame
  }

  let { frames, shown }: Props = $props()
</script>

<div class="card">
  <span class="kicker">
    <span>Frame <span class="arrow">▸</span></span>
    <span>of {frames.at(-1)?.number}</span>
  </span>
  <Slot key="k-number" class="numeral">{shown.number}</Slot>
  <Slot key="k-name" class="name">{shown.name}</Slot>
  <Slot key="k-note" class="note">{shown.note}</Slot>
  <span class="gauge">
    {#each frames as item (item.path)}
      <span class={['tick', { lit: item === shown }]}></span>
    {/each}
  </span>
  <span class="stock">35 mm · 4 perf</span>
</div>

<style>
  .card {
    position: absolute;
    inset: 0;
    display: flex;
    flex-direction: column;
    color: var(--ink);
  }

  .kicker {
    display: flex;
    justify-content: space-between;
    padding-bottom: calc(2 * var(--u));
    border-bottom: max(1px, 0.5 * var(--u)) solid var(--ink);
    font: 600 max(0.5625rem, 2.4 * var(--u)) / 1 var(--mono);
    letter-spacing: 0.12em;
    text-transform: uppercase;
  }

  .arrow {
    color: var(--vermilion);
  }

  .card :global(.numeral) {
    margin-top: calc(4 * var(--u));
    font: 800 calc(34 * var(--u)) / 0.86 var(--grotesk);
    font-stretch: 62%;
    font-variant-numeric: tabular-nums;
    letter-spacing: -0.03em;
  }

  .card :global(.name) {
    margin-top: calc(3 * var(--u));
    font: 800 calc(8 * var(--u)) / 1.05 var(--grotesk);
    font-stretch: 75%;
    letter-spacing: 0.01em;
    text-transform: uppercase;
  }

  .card :global(.note) {
    margin-top: calc(1.5 * var(--u));
    font: 500 max(0.5625rem, 2.6 * var(--u)) / 1.3 var(--mono);
    letter-spacing: 0.04em;
    color: var(--ink-3);
  }

  .gauge {
    display: flex;
    gap: calc(1.5 * var(--u));
    margin-top: auto;
  }

  .tick {
    flex: 1;
    height: calc(2.5 * var(--u));
    background: color-mix(in oklab, var(--ink) 18%, transparent);
    transition: background-color 0.35s var(--settle);
  }

  .tick.lit {
    background: var(--ink);
  }

  .stock {
    margin-top: calc(2.5 * var(--u));
    font: 500 max(0.5rem, 2.2 * var(--u)) / 1 var(--mono);
    letter-spacing: 0.12em;
    text-transform: uppercase;
    color: var(--ink-3);
  }
</style>

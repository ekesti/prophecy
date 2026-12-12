<!--
  @component
  The K: the paper between the E and the hole, x 124 to 252 and y 12 to 148
  on the plate, whose right edge is the hole's chevron. Its stem (x 130 to
  192) carries the scene's own panel: a count as large as the stem is
  wide, a board of entries, or a count over a ruled blank form. Its
  upper arm is a flag in the frame's spot colour carrying the status, and
  its lower arm a halftone screen, both cut parallel to the chevron and
  level with the cuts' top and foot edges, as the stem is. Its lines roll
  when the frame changes.

  Units are the plate's, counted from the box's top left (124, 12).
-->
<script lang="ts">
  import type { Frame } from './frames.ts'
  import Slot from './slot.svelte'

  interface Props {
    /**
     * The frame shown: the page's own, or the one in the gate in the index.
     */
    shown: Frame
  }

  let { shown }: Props = $props()

  /**
   * Each arm: a right triangle 49 across and 62.5 down, from the cut's top
   * or foot edge to near the chevron's point, its long side 4 units in from
   * the chevron.
   */
  const ARM = { width: 49, height: 62.5 }

  /**
   * The halftone in the lower arm, on a 3-unit screen: each dot is largest
   * at the arm's outer corner and shrinks away from it, and only dots that
   * fit whole inside the arm are drawn, so none is cut by its edges.
   */
  const DOTS = screen(3, 1.3)

  type Dot = { x: number; y: number; r: number }

  function screen(step: number, largest: number): Dot[] {
    const { width, height } = ARM
    const across = (span: number): number[] =>
      Array.from(
        { length: Math.floor(span / step) },
        (_, n) => (n + 0.5) * step,
      )
    const long = Math.hypot(width, height)
    return across(height)
      .flatMap((y) => across(width).map((x) => ({ x, y })))
      .map(({ x, y }) => ({
        x,
        y,
        r: largest * (1 - Math.hypot(x, height - y) / long),
      }))
      .filter(fits)
  }

  /**
   * Whether a dot lies whole inside the arm, clear of its long side by a
   * little more than its radius, and big enough to print.
   */
  function fits({ x, y, r }: Dot): boolean {
    const { width, height } = ARM
    const inside = (width * y - height * x) / Math.hypot(width, height)
    return r >= 0.3 && x >= r && y + r <= height && inside >= r + 0.4
  }
</script>

<div class="card">
  <div class={['stem', shown.panel.kind]}>
    {#if shown.panel.kind === 'board'}
      {#each shown.panel.entries as [name, state], index (index)}
        <div class="entry">
          <Slot key="k-board-{index}-state" class="entry-state"
            >{String(index + 1).padStart(2, '0')} · {state}</Slot
          >
          <Slot key="k-board-{index}-name" class="entry-name">{name}</Slot>
        </div>
      {/each}
    {:else}
      <div class="what">
        <Slot key="k-label" class="what-label">{shown.panel.label}</Slot>
        <Slot key="k-note" class="what-note">{shown.panel.note}</Slot>
      </div>
      <Slot key="k-count" class="figure">{shown.panel.value}</Slot>
      {#if shown.panel.kind === 'form'}
        <div class="ruled"></div>
      {/if}
    {/if}
  </div>

  <div class="flag">
    <span class="flag-label">Status</span>
    <Slot key="k-status" class="status">{shown.status}</Slot>
  </div>

  <svg
    class="dots"
    viewBox="0 0 {ARM.width} {ARM.height}"
    aria-hidden="true"
  >
    {#each DOTS as dot, index (index)}
      <circle cx={dot.x} cy={dot.y} r={dot.r} />
    {/each}
  </svg>
</div>

<style>
  .card {
    position: absolute;
    inset: 0;
    color: var(--ink);
  }

  /* The stem: x 130 to 192, y 12 to 148, level with the cuts' edges. */
  .stem {
    position: absolute;
    left: calc(6 * var(--u));
    top: 0;
    width: calc(62 * var(--u));
    height: calc(136 * var(--u));
    display: flex;
    flex-direction: column;
  }

  .what {
    display: flex;
    flex-direction: column;
    gap: calc(2 * var(--u));
    padding-bottom: calc(3 * var(--u));
    border-bottom: calc(1.2 * var(--u)) solid var(--ink);
  }

  .what :global(.what-label) {
    font: 900 calc(9 * var(--u)) / 0.85 var(--grotesk);
    font-stretch: 62%;
    letter-spacing: 0.01em;
    text-transform: uppercase;
  }

  .what :global(.what-note) {
    font: 500 max(0.5rem, 2.2 * var(--u)) / 1 var(--mono);
    letter-spacing: 0.12em;
    text-transform: uppercase;
    color: var(--ink-3);
  }

  .stem :global(.figure) {
    font-weight: 900;
    font-family: var(--grotesk);
    font-stretch: 62%;
    font-variant-numeric: tabular-nums;
    letter-spacing: -0.02em;
  }

  /* A count: the number as large as the stem is wide, down at its foot. */
  .count {
    justify-content: space-between;
  }

  .count :global(.figure) {
    font-size: calc(66 * var(--u));
    line-height: 0.76;
  }

  /* A board: four entries, each a quarter of the stem under a heavy rule. */
  .board {
    justify-content: space-between;
  }

  .entry {
    display: flex;
    flex: 1;
    flex-direction: column;
    justify-content: space-between;
    padding-block: calc(2.5 * var(--u)) calc(3 * var(--u));
    border-top: calc(1.2 * var(--u)) solid var(--ink);
  }

  .entry :global(.entry-state) {
    font: 500 max(0.5rem, 2.2 * var(--u)) / 1 var(--mono);
    letter-spacing: 0.12em;
    text-transform: uppercase;
    color: var(--ink-3);
  }

  .entry :global(.entry-name) {
    font: 900 calc(8.5 * var(--u)) / 0.85 var(--grotesk);
    font-stretch: 62%;
    letter-spacing: 0.01em;
    text-transform: uppercase;
  }

  /* A form: the count, then blank ruled lines to the foot, with a margin. */
  .form :global(.figure) {
    margin-top: calc(4 * var(--u));
    font-size: calc(30 * var(--u));
    line-height: 0.78;
  }

  .ruled {
    flex: 1;
    margin-top: calc(5 * var(--u));
    background:
      linear-gradient(var(--vermilion), var(--vermilion)) calc(7 * var(--u))
        0 / max(1px, 0.5 * var(--u)) 100% no-repeat,
      repeating-linear-gradient(
        to bottom,
        transparent 0 calc(8.5 * var(--u)),
        color-mix(in oklab, var(--ink) 38%, transparent)
          calc(8.5 * var(--u))
          calc(8.5 * var(--u) + max(1px, 0.4 * var(--u)))
      );
    border-bottom: calc(1.2 * var(--u)) solid var(--ink);
  }

  /*
    The upper arm: from (196, 12), level with the cuts' top edge, along to
    (245, 12), down parallel to the chevron to (196, 74.5).
  */
  .flag {
    position: absolute;
    left: calc(72 * var(--u));
    top: 0;
    width: calc(49 * var(--u));
    height: calc(62.5 * var(--u));
    display: flex;
    flex-direction: column;
    gap: calc(1.4 * var(--u));
    padding: calc(3 * var(--u));
    clip-path: polygon(0 0, 100% 0, 0 100%);
    background: var(--vermilion);
    color: var(--paper);
  }

  .flag-label {
    font: 500 max(0.5rem, 2.2 * var(--u)) / 1 var(--mono);
    letter-spacing: 0.14em;
    text-transform: uppercase;
    opacity: 0.8;
  }

  .flag :global(.status) {
    font: 900 calc(9 * var(--u)) / 0.85 var(--grotesk);
    font-stretch: 62%;
    letter-spacing: 0.01em;
    text-transform: uppercase;
  }

  /*
    The lower arm: from (196, 85.5) down to (196, 148), level with the cuts'
    foot edge, along to (245, 148).
  */
  .dots {
    position: absolute;
    left: calc(72 * var(--u));
    top: calc(73.5 * var(--u));
    width: calc(49 * var(--u));
    height: calc(62.5 * var(--u));
    fill: var(--ink);
  }
</style>

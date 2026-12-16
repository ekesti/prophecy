<!--
  @component
  Default K-area panel: the paper between the E and the hole, x 124 to 252
  and y 12 to 148 on the plate, whose right edge is the hole's chevron. Its
  stem (x 130 to 192) carries the scene's own panel: a count as large as the
  stem is wide, a board of entries, or a count over a ruled blank form, level
  with the cuts' top and foot edges. Its arms, along the chevron, are left as
  bare paper. Routes can replace this entire region via `<Areas>` `{#snippet k()}`.

  Units are the plate's, counted from the box's top left (124, 12).
-->
<script lang="ts">
  import type { Frame } from '../frames/frames.ts'
  import Slot from './slot.svelte'

  interface Props {
    /**
     * The frame shown: the page's own, or the one in the gate in the index.
     */
    shown: Frame
  }

  let { shown }: Props = $props()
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
    font: 500 calc(3.45 * var(--u)) / 1.2 var(--grotesk);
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
    border-top: calc(0.75 * var(--u)) solid var(--ink);
  }

  .entry :global(.entry-state) {
    font: 550 calc(3.45 * var(--u)) / 1.2 var(--grotesk);
    font-variant-numeric: tabular-nums;
    color: var(--ink-3);
  }

  .entry :global(.entry-name) {
    font: 900 calc(10.5 * var(--u)) / 0.9 var(--grotesk);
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

  @media (width < 680px) and (max-aspect-ratio: 20/23) {
    :global(.site:not([data-back])) .stem {
      inset: var(--panel-top) 0 auto;
      width: auto;
      height: var(--panel-height);
      display: grid;
      grid-template-columns: 1fr 1fr;
      gap: calc(4 * var(--u)) var(--column-gap);
    }

    :global(.site:not([data-back])) .stem :global(.entry-state),
    :global(.site:not([data-back])) .what :global(.what-note) {
      font-size: calc(5.5 * var(--u));
    }

    :global(.site:not([data-back])) .entry :global(.entry-name) {
      font-size: calc(11 * var(--u));
    }

    :global(.site:not([data-back])) .form :global(.figure) {
      align-self: end;
      margin: 0;
      font-size: calc(36 * var(--u));
    }

    :global(.site:not([data-back])) .ruled {
      grid-area: 1 / 2 / 3;
      margin: 0;
    }

    :global(.site[data-back]) .entry {
      justify-content: center;
    }

    :global(.site[data-back]) .entry :global(.entry-state),
    :global(.site[data-back]) .what :global(.what-note) {
      display: none;
    }

    :global(.site[data-back]) .entry :global(.entry-name),
    :global(.site[data-back]) .what :global(.what-label) {
      font-size: calc(13 * var(--u));
    }

    :global(.site[data-back]) .what :global(.what-label) {
      font-size: calc(11.5 * var(--u));
    }
  }
</style>

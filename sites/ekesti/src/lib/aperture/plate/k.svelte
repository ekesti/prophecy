<!--
  @component
  The K: the paper between the E and the hole, x 124 to 252 and y 12 to 148
  on the plate, whose right edge is the hole's chevron. On the root route,
  its upper half carries a tapered four-line kinetic slogan hugging the
  chevron; on other routes its stem (x 130 to 192) carries the scene's own
  panel with bare paper arms. Its lines roll when the frame changes.

  Units are the plate's, counted from the box's top left (124, 12).
-->
<script lang="ts">
  import type { Attachment } from 'svelte/attachments'

  import type { Frame } from '../frames/frames.ts'
  import { type SloganView, initial_view, loop_slogans } from './slogan.ts'
  import Slot from './slot.svelte'

  interface Props {
    /**
     * The frame shown: the page's own, or the one in the gate in the index.
     */
    shown: Frame
  }

  let { shown }: Props = $props()

  let view = $state<SloganView>(initial_view())

  const animate_slogan: Attachment<HTMLElement> = (node) =>
    loop_slogans(node, (next) => {
      view = next
    })
</script>

<div class="card">
  {#if shown.section === ''}
    <div class="slogan" {@attach animate_slogan}>
      <div class="row">
        <span class="cue" data-cue="0" aria-hidden="true"></span>
        <Slot key="k-slogan-0" class="slogan-line anchor-top">
          <span class="wipe-wrap">
            <span class="wipe-text">{view.wipe.text}</span>
            {#if view.wipe.hold}
              <span class="wipe-hold" aria-hidden="true"
                >{view.wipe.hold}</span
              >
            {/if}
            <span class="wipe-rect" aria-hidden="true"></span>
          </span>
        </Slot>
      </div>

      <div class="row">
        <span class="cue" data-cue="1" aria-hidden="true"></span>
        <Slot key="k-slogan-1" class="slogan-line quiet">
          <span>{view.rewrite.before}</span>{#if view.rewrite.active}<span
              class="head">{view.rewrite.active}</span
            >{/if}{#if view.rewrite.after}<span class="tail"
              >{view.rewrite.after}</span
            >{/if}
        </Slot>
      </div>

      <div class="row">
        <span class="cue" data-cue="2" aria-hidden="true"></span>
        <Slot key="k-slogan-2" class="slogan-line quiet">
          <span class="slide-wrap">
            <span class="slide-text">{view.slide}</span>
          </span>
        </Slot>
      </div>

      <div class="row">
        <span class="cue" data-cue="3" aria-hidden="true"></span>
        <Slot key="k-slogan-3" class="slogan-line anchor-tip">
          <span class="curtain-text">{view.curtain}</span>
        </Slot>
      </div>
    </div>
  {:else}
    <div class={['stem', shown.panel.kind]}>
      {#if shown.panel.kind === 'board'}
        {#each shown.panel.entries as [name, state], index (index)}
          <div class="entry">
            <Slot key="k-board-{index}-state" class="entry-state"
              >{String(index + 1).padStart(2, '0')} · {state}</Slot
            >
            <Slot key="k-board-{index}-name" class="entry-name">{name}</Slot
            >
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
  {/if}
</div>

<style>
  .card {
    position: absolute;
    inset: 0;
    color: var(--ink);
  }

  /*
    Upper half of the K (x 132.5 to the chevron, y 13 to 79): optically
    level with the top cut and chevron apex, with transient vermilion cues
    appearing in the left margin only when a line moves.
  */
  .slogan {
    position: absolute;
    left: calc(8.5 * var(--u));
    top: calc(1 * var(--u));
    height: calc(66 * var(--u));
    display: flex;
    flex-direction: column;
    justify-content: space-between;
  }

  .row {
    position: relative;
    display: flex;
    align-items: center;
  }

  .cue {
    position: absolute;
    left: calc(-3.8 * var(--u));
    top: calc(0.8 * var(--u));
    bottom: calc(0.8 * var(--u));
    width: calc(1.2 * var(--u));
    background: var(--vermilion);
    opacity: 0;
    transform: scaleY(0);
    will-change: transform, opacity;
    pointer-events: none;
  }

  .slogan :global(.slogan-line) {
    font: 900 calc(18.5 * var(--u)) / 0.84 var(--grotesk);
    font-stretch: 72%;
    letter-spacing: -0.02em;
    text-transform: uppercase;
    white-space: nowrap;
  }

  .slogan :global(.anchor-top) {
    color: var(--ink);
  }

  .slogan :global(.quiet) {
    color: color-mix(in oklab, var(--ink) 70%, transparent);
  }

  .slogan :global(.anchor-tip) {
    color: var(--vermilion);
  }

  .wipe-wrap {
    position: relative;
    display: inline-grid;
    vertical-align: top;
  }

  .wipe-text,
  .wipe-hold {
    grid-area: 1 / 1;
  }

  .wipe-hold {
    visibility: hidden;
  }

  .wipe-rect {
    position: absolute;
    inset: -0.04em -0.03em;
    background: var(--ink);
    opacity: 0;
    transform: scaleX(0);
    will-change: transform;
    pointer-events: none;
  }

  .head {
    color: var(--ink);
    box-shadow: inset 0 -0.08em 0 var(--vermilion);
  }

  .tail {
    color: color-mix(in oklab, var(--ink) 26%, transparent);
  }

  .slide-wrap {
    display: inline-block;
    overflow: hidden;
    padding-block: 0.04em;
    margin-block: -0.04em;
    vertical-align: top;
  }

  .slide-text {
    display: inline-block;
    will-change: transform, opacity;
  }

  .curtain-text {
    display: inline-block;
    will-change: clip-path, transform, opacity;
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
    font: 500 max(0.5625rem, 2.53 * var(--u)) / 1.2 var(--grotesk);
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
    font: 500 max(0.5625rem, 2.53 * var(--u)) / 1.2 var(--grotesk);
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
</style>

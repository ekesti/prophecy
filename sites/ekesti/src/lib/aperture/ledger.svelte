<!--
  @component
  The E: the plate's ink letter, x 12 to 124 and y 12 to 148, printed in
  paper. Its spine (x 12 to 50) carries the scene's own word, running up the
  letter from its foot; each of its three arms (from x 50: y 12 to 45, 65
  to 95 and 115 to 148) one fact, a small label over its value. Its lines
  roll when the frame changes.

  Units are the plate's, counted from the box's top left (12, 12).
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
   * Where each arm's fact box starts, 25 deep and centred on its arm.
   */
  const ARMS = [4, 55.5, 107]
</script>

<div class="e">
  <div class="upright">
    <Slot key="e-word" class="title">{shown.kicker}</Slot>
  </div>

  {#each shown.facts as [term, value], index (index)}
    <div class="arm" style:top="calc({ARMS[index]} * var(--u))">
      <Slot key="e-{index}-term" class="term">{term}</Slot>
      <Slot key="e-{index}-value" class="value">{value}</Slot>
    </div>
  {/each}
</div>

<style>
  .e {
    position: absolute;
    inset: 0;
    color: var(--on-ink);
  }

  /*
    The name, set across a box 100 long and 26 deep, then turned a quarter
    to read up the spine from its foot: the box's top left sits at (6, 129),
    so it fills x 6 to 32 and y 29 to 129, clear of the chamfer.
  */
  .upright {
    position: absolute;
    left: calc(6 * var(--u));
    top: calc(129 * var(--u));
    width: calc(100 * var(--u));
    height: calc(26 * var(--u));
    display: flex;
    align-items: center;
    transform-origin: 0 0;
    rotate: -90deg;
  }

  .upright :global(.title) {
    font: 900 calc(20 * var(--u)) / 1 var(--grotesk);
    font-stretch: 62%;
    text-transform: uppercase;
  }

  /* Each arm's fact, from x 56, centred on the arm. */
  .arm {
    position: absolute;
    left: calc(44 * var(--u));
    right: calc(4 * var(--u));
    display: flex;
    flex-direction: column;
    justify-content: center;
    gap: calc(1.6 * var(--u));
    height: calc(25 * var(--u));
  }

  .arm :global(.term) {
    font: 500 max(0.5rem, 2.2 * var(--u)) / 1 var(--mono);
    letter-spacing: 0.14em;
    text-transform: uppercase;
    color: var(--vermilion-on-ink);
  }

  .arm :global(.value) {
    font: 800 calc(8 * var(--u)) / 1 var(--grotesk);
    font-stretch: 70%;
    text-transform: uppercase;
  }
</style>

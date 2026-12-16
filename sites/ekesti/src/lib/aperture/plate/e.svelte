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
  import type { Frame } from '../frames/frames.ts'
  import Slot from './slot.svelte'

  interface Props {
    /**
     * The frame shown: the page's own, or the one in the gate in the index.
     */
    shown: Frame
    /**
     * Plate is stepped back into the canvas overview: redact the small
     * accent labels into crisp spoiler blocks, leaving only the clear value
     * lines.
     */
    canvas?: boolean
  }

  let { shown, canvas = false }: Props = $props()

  /**
   * Where each arm's fact box starts, 25 deep and centred on its arm.
   */
  const ARMS = [4, 55.5, 107]
</script>

<div class={['e', { canvas }]}>
  <div class="upright">
    <Slot key="e-word" class="title">{shown.kicker}</Slot>
  </div>

  {#each shown.facts as [term, value], index (index)}
    <div
      class="arm"
      style:--arm={ARMS[index]}
      style:--delay="{index * 55}ms"
    >
      <span class="term-wrap">
        <Slot key="e-{index}-term" class="term">{term}</Slot>
      </span>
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
    top: calc(var(--arm) * var(--u));
    left: calc(44 * var(--u));
    right: calc(4 * var(--u));
    display: flex;
    flex-direction: column;
    justify-content: center;
    gap: calc(1.6 * var(--u));
    height: calc(25 * var(--u));
  }

  .term-wrap {
    position: relative;
    display: block;
    width: fit-content;
    min-width: calc(14 * var(--u));
    font: 500 max(0.5625rem, 2.53 * var(--u)) / 1.2 var(--grotesk);
  }

  .term-wrap::after {
    content: '';
    position: absolute;
    inset: 0.14em 0 0.12em;
    background: var(--vermilion-on-ink);
    transform-origin: 100% 50%;
    transform: scaleX(0);
    pointer-events: none;
  }

  .arm :global(.term) {
    font: inherit;
    color: var(--vermilion-on-ink);
  }

  .canvas .term-wrap :global(.term) {
    opacity: 0;
  }

  .canvas .term-wrap::after {
    transform-origin: 0% 50%;
    transform: scaleX(1);
  }

  .arm :global(.value) {
    font: 800 calc(8 * var(--u)) / 1 var(--grotesk);
    font-stretch: 70%;
    text-transform: uppercase;
  }

  @media (width < 680px) and (max-aspect-ratio: 20/23) {
    :global(.site:not([data-back])) .upright,
    :global(.site:not([data-back])) .arm {
      display: none;
    }
  }

  @container aperture (aspect-ratio < 5/2) {
    .upright {
      opacity: clamp(0, 4 - 5 * var(--gate-progress, 1), 1);
    }
  }

  @container aperture (aspect-ratio < 17/10) and (aspect-ratio > 1/2) {
    .arm {
      opacity: clamp(0, 4 - 5 * var(--gate-progress, 1), 1);
    }
  }

  @container aperture (17/10 <= aspect-ratio < 21/10) {
    .arm {
      transform-origin: left center;
      translate: calc(
        max(0px, -1 * var(--ox) - 51 * var(--u)) * var(--gate-progress, 1)
      );
      scale: calc(1 - 0.34 * var(--gate-progress, 1));
    }

    .term-wrap {
      font-size: calc(3.6 * var(--u));
    }
  }

  @media (width < 680px) and (height >= 640px) and (max-aspect-ratio: 1/2) {
    :global(.site:not([data-back])) .arm {
      display: flex;
      top: calc((111 - var(--arm)) * var(--u));
      left: clamp(
        77 * var(--u),
        156.5 * var(--u) - var(--room) / 4,
        84 * var(--u)
      );
      width: calc(30 * var(--u));
      align-items: center;
      text-align: center;
      rotate: -90deg;
    }

    :global(.site:not([data-back])) .term-wrap {
      font-size: calc(4.8 * var(--u));
    }

    :global(.site:not([data-back])) .term-wrap::after {
      display: none;
    }

    :global(.site:not([data-back])) .term-wrap :global(.term) {
      opacity: 1;
    }

    :global(.site:not([data-back])) .arm :global(.value) {
      font-size: calc(4.85 * var(--u));
      font-stretch: 64%;
    }
  }

  @media (prefers-reduced-motion: no-preference) and (hover: hover) {
    .term-wrap :global(.term) {
      transition: opacity 150ms ease 80ms;
    }

    .canvas .term-wrap :global(.term) {
      transition: opacity 160ms ease calc(var(--delay, 0ms) + 120ms);
    }

    .term-wrap::after {
      transition: transform 380ms var(--respond) var(--delay, 0ms);
    }

    .canvas .term-wrap::after {
      transition: transform 420ms var(--respond) var(--delay, 0ms);
    }
  }
</style>

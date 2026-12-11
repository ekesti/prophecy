<!--
  @component
  A technical specimen emblem for the K card, one per film frame: an orbital
  reticle for the studio index, a four-module system grid for projects, and
  a ruled editorial folio for writing. Drawn in plate ink with one vermilion
  focal mark.
-->
<script lang="ts">
  import type { Emblem } from './frames.ts'

  interface Props {
    kind: Emblem
  }

  let { kind }: Props = $props()
</script>

<div class="emblem" aria-hidden="true">
  <svg viewBox="0 0 58 42" fill="none">
    <!-- Corner registration ticks of the specimen frame. -->
    <path
      class="reg"
      d="M0.5 4V0.5H4M54 0.5H57.5V4M0.5 38V41.5H4M54 41.5H57.5V38"
    />

    {#if kind === 'orbit'}
      <path class="axis" d="M6 21H52M29 4V38" />
      <path
        class="tick"
        d="M12 19.5V22.5M46 19.5V22.5M27.5 8H30.5M27.5 34H30.5"
      />
      <circle class="dash" cx="29" cy="21" r="14.5" />
      <ellipse
        class="line"
        cx="29"
        cy="21"
        rx="20.5"
        ry="8.2"
        transform="rotate(-22 29 21)"
      />
      <circle class="line" cx="29" cy="21" r="4.8" />
      <circle class="solid" cx="29" cy="21" r="1.6" />
      <circle class="signal" cx="45.8" cy="14.2" r="2.2" />
    {:else if kind === 'modules'}
      <path
        class="axis"
        d="M25 13H33M25 29H33M15.5 19V23M42.5 19V23M29 13V29"
      />
      <rect class="line" x="6" y="7" width="19" height="12" rx="1.8" />
      <path class="axis" d="M9.5 11H18.5M9.5 14.5H15" />
      <rect class="solid" x="33" y="7" width="19" height="12" rx="1.8" />
      <rect
        class="knockout"
        x="36.5"
        y="14"
        width="9"
        height="1.8"
        rx="0.6"
      />
      <circle class="signal" cx="48" cy="11" r="1.8" />
      <rect class="line" x="6" y="23" width="19" height="12" rx="1.8" />
      <circle class="solid" cx="11" cy="29" r="1.1" />
      <circle class="solid" cx="15.5" cy="29" r="1.1" />
      <circle class="solid" cx="20" cy="29" r="1.1" />
      <rect class="line" x="33" y="23" width="19" height="12" rx="1.8" />
      <path class="line" d="M46.5 23L52 28.5" />
      <circle class="solid" cx="29" cy="21" r="1.7" />
    {:else}
      <rect class="line" x="11" y="4" width="36" height="34" rx="1.8" />
      <path class="axis" d="M19 4V38M11 10.5H47" />
      <path class="tick" d="M14 15.5H16.5M14 21H16.5M14 26.5H16.5" />
      <rect
        class="solid"
        x="22.5"
        y="14.2"
        width="17"
        height="2.3"
        rx="0.5"
      />
      <path
        class="body"
        d="M22.5 20.5H42.5M22.5 24.5H39.5M22.5 28.5H41.5M22.5 32.5H32"
      />
      <rect
        class="signal"
        x="34"
        y="30.8"
        width="1.8"
        height="3.4"
        rx="0.4"
      />
    {/if}
  </svg>
</div>

<style>
  .emblem {
    margin-top: calc(4 * var(--u));
    padding: calc(2 * var(--u)) 0;
  }

  svg {
    display: block;
    width: 100%;
    height: auto;
  }

  .reg {
    stroke: color-mix(in oklab, var(--ink) 38%, transparent);
    stroke-width: 0.7;
  }

  .axis {
    stroke: color-mix(in oklab, var(--ink) 26%, transparent);
    stroke-width: 0.65;
  }

  .tick {
    stroke: color-mix(in oklab, var(--ink) 55%, transparent);
    stroke-width: 0.75;
  }

  .dash {
    stroke: color-mix(in oklab, var(--ink) 36%, transparent);
    stroke-width: 0.7;
    stroke-dasharray: 2 2.2;
  }

  .line {
    stroke: var(--ink);
    stroke-width: 1.05;
  }

  .body {
    stroke: color-mix(in oklab, var(--ink) 62%, transparent);
    stroke-width: 1.1;
    stroke-linecap: round;
  }

  .solid {
    fill: var(--ink);
  }

  .knockout {
    fill: var(--paper);
  }

  .signal {
    fill: var(--vermilion);
  }
</style>

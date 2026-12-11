<!--
  @component
  The intro overlay (intro.ts plays it). Before the script, it shows the
  static mark on the ground's ink; if the script never comes, it lifts and
  the composition beneath shows.
-->
<script lang="ts">
  import { FULL, LEAD, PLATE } from './geometry.ts'
  import type { IntroParts } from './intro.ts'

  let overlay: HTMLDivElement
  let stage: SVGGElement
  let cover: SVGPathElement
  let full: SVGPathElement
  let lead: SVGPathElement
  let shutter: SVGRectElement

  /**
   * The parts intro.ts moves, once mounted.
   */
  export function parts(): IntroParts {
    return { overlay, stage, cover, full, lead, shutter }
  }
</script>

<div class="intro" bind:this={overlay} aria-hidden="true">
  <svg class="mark" viewBox="0 0 {PLATE.lead} {PLATE.height}">
    <path d={LEAD} fill-rule="evenodd" />
  </svg>
  <svg class="stage">
    <g bind:this={stage}>
      <path class="ground" bind:this={cover} fill-rule="evenodd" />
      <path
        class="face"
        bind:this={full}
        d={FULL}
        fill-rule="evenodd"
        style:display="none"
      />
      <rect
        class="ground"
        bind:this={shutter}
        x={PLATE.lead}
        y="-2"
        width={PLATE.width}
        height={PLATE.height + 4}
      />
      <path class="face" bind:this={lead} d={LEAD} fill-rule="evenodd" />
    </g>
  </svg>
</div>

<svelte:head>
  <noscript>
    <style>
      .intro {
        display: none !important;
      }
    </style>
  </noscript>
</svelte:head>

<style>
  .intro {
    position: absolute;
    inset: 0;
    background: var(--ink);
    animation: aperture-lift 0.4s 5s both;
  }

  :global(.is-live) > .intro {
    background: none;
    animation: none;
  }

  .intro:global([data-state='idle']) {
    display: none;
  }

  @keyframes aperture-lift {
    to {
      visibility: hidden;
      opacity: 0;
    }
  }

  /* The static mark matches the controller's first pose exactly. */
  .mark {
    position: absolute;
    top: 50%;
    left: 50%;
    height: min(56px, 8cqh, 80cqw * 160 / 600);
    translate: -50% -50%;
    fill: var(--paper);
  }

  .stage {
    position: absolute;
    inset: 0;
    width: 100%;
    height: 100%;
    visibility: hidden;
  }

  :global(.is-live) > .intro .mark {
    display: none;
  }

  :global(.is-live) > .intro .stage {
    visibility: visible;
  }

  .ground {
    fill: var(--ink);
  }

  .face {
    fill: var(--paper);
  }
</style>

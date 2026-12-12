<!--
  @component
  The intro overlay (motion/intro.ts plays it). From the server's first paint it
  shows the static mark on the ground's ink, with a loader under it, drawn
  and run by CSS alone, while the page's faces and images and the
  controller's chunk arrive. The loader goes as the plate expands; if the
  script never comes, the overlay lifts and the composition beneath shows.
-->
<script lang="ts">
  import { FULL, LEAD, PLATE } from '#lib/brand/mark.ts'

  import type { IntroParts } from '../motion/intro.ts'

  let overlay: HTMLDivElement
  let stage: SVGGElement
  let cover: SVGPathElement
  let full: SVGPathElement
  let lead: SVGPathElement
  let shutter: SVGRectElement

  /**
   * The parts motion/intro.ts moves, once mounted.
   */
  export function parts(): IntroParts {
    return { overlay, stage, cover, full, lead, shutter }
  }
</script>

<div
  class="intro"
  bind:this={overlay}
  style:--lead={PLATE.lead / PLATE.height}
  aria-hidden="true"
>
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
  <!-- Last, so the stage's cover, which fills the screen, stays under it. -->
  <span class="loader"></span>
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
    /* The static mark's height: the controller's first pose (plate/geometry.ts). */
    --mark: min(56px, 8cqh, 80cqw * 160 / 600);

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
    height: var(--mark);
    translate: -50% -50%;
    fill: var(--paper);
  }

  /*
    The loader: a track as wide as the mark, under it, filling with paper.
    Over the held second (entrance/ready.ts) it runs most of the way, then
    creeps while anything is still coming, so it never sits still or runs
    out. Once the page is ready a second run, in the same paper, sweeps
    from the left over the first to full (TIMING.fill), and the bar holds
    there full (TIMING.full) before it fades, slowly, as the plate starts
    to expand.
  */
  .loader {
    position: absolute;
    top: calc(50% + var(--mark) / 2 + max(14px, var(--mark) / 3));
    left: 50%;
    width: calc(var(--mark) * var(--lead));
    height: 2px;
    overflow: hidden;
    translate: -50% 0;
    background: color-mix(in oklab, var(--paper) 16%, transparent);
    transform-origin: center;
    animation: aperture-loader-in 0.4s cubic-bezier(0.2, 0, 0, 1) both;
  }

  /* In: the track draws out from its centre as it fades up. */
  @keyframes aperture-loader-in {
    from {
      opacity: 0;
      scale: 0.4 1;
    }
  }

  /* Out: it closes back in to its centre as it fades. */
  @keyframes aperture-loader-out {
    to {
      opacity: 0;
      scale: 0.4 1;
    }
  }

  .loader::before,
  .loader::after {
    content: '';
    position: absolute;
    inset: 0;
    background: var(--paper);
    transform-origin: left;
    scale: 0 1;
  }

  .loader::after {
    animation:
      aperture-load 1s cubic-bezier(0.3, 0, 0.2, 1) both,
      aperture-creep 8s 1s cubic-bezier(0, 0, 0.2, 1) both;
  }

  .intro:global([data-phase]) .loader::before {
    animation: aperture-full 0.3s cubic-bezier(0.2, 0, 0, 1) both;
  }

  @keyframes aperture-load {
    to {
      scale: 0.8 1;
    }
  }

  @keyframes aperture-creep {
    from {
      scale: 0.8 1;
    }

    to {
      scale: 0.96 1;
    }
  }

  @keyframes aperture-full {
    to {
      scale: 1 1;
    }
  }

  .intro:global([data-phase='expand']) .loader {
    animation: aperture-loader-out 0.45s cubic-bezier(0.4, 0, 1, 1) both;
  }

  @media (prefers-reduced-motion: reduce) {
    /* No run: the bar stands half lit while waiting, then lights fully. */
    .loader {
      animation-name: none;
    }

    .intro:global([data-phase='expand']) .loader {
      animation: aperture-loader-fade 0.3s linear both;
    }

    @keyframes aperture-loader-fade {
      to {
        opacity: 0;
      }
    }

    .loader::after {
      scale: 1 1;
      opacity: 0.4;
      animation: none;
    }

    .intro:global([data-phase]) .loader::before {
      scale: 1 1;
      animation: none;
    }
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

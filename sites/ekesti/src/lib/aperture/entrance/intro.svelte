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
  <span class="loader"></span>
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
    The loader: a track as wide as the mark, under it, with a short paper
    run sweeping across it. It stays through the wait, the stage's Lead
    included, and fades as the plate starts to expand.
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
    transition: opacity 0.2s ease-out;
  }

  .loader::after {
    content: '';
    position: absolute;
    inset-block: 0;
    left: 0;
    width: 36%;
    background: var(--paper);
    animation: aperture-load 1.1s cubic-bezier(0.65, 0, 0.35, 1) infinite;
  }

  @keyframes aperture-load {
    from {
      translate: -100% 0;
    }

    to {
      translate: 280% 0;
    }
  }

  .intro:global([data-phase='expand']) .loader {
    opacity: 0;
  }

  @media (prefers-reduced-motion: reduce) {
    .loader::after {
      width: 100%;
      opacity: 0.5;
      animation: aperture-wait 1.6s ease-in-out infinite alternate;
    }

    @keyframes aperture-wait {
      to {
        opacity: 0.15;
      }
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

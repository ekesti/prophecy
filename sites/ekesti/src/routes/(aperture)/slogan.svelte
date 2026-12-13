<!--
  @component
  Root route K-area kinetic slogan: sits in the upper half of the K (x 132.5
  to the chevron, y 13 to 79), optically level with the top cut and chevron
  apex, with transient vermilion cues appearing in the left margin when a pair
  updates.
-->
<script lang="ts">
  import { untrack } from 'svelte'
  import type { Attachment } from 'svelte/attachments'

  import { Slot } from '#lib/aperture/index.ts'

  import {
    type Slogan,
    type SloganView,
    initial_view,
    loop_slogans,
  } from './slogan.ts'

  interface Props {
    slogans: readonly Slogan[]
  }

  let { slogans }: Props = $props()

  let view = $state<SloganView>(untrack(() => initial_view(slogans)))

  const animate: Attachment<HTMLElement> = (node) =>
    loop_slogans(node, slogans, (next) => {
      view = next
    })
</script>

<div class="card">
  <div class="slogan" {@attach animate}>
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
</div>

<style>
  .card {
    position: absolute;
    inset: 0;
    color: var(--ink);
  }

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
    /* Match Archivo's uppercase cap-to-baseline height (0.686em inside 0.84em line box). */
    top: calc(1.26 * var(--u));
    bottom: calc(1.59 * var(--u));
    width: calc(1.2 * var(--u));
    background: var(--vermilion);
    opacity: 0;
    transform: scaleY(0);
    will-change: transform, opacity;
    pointer-events: none;
  }

  .slogan :global(.slogan-line) {
    font: 900 calc(18.5 * var(--u)) / 0.84 var(--grotesk);
    font-stretch: 73%;
    letter-spacing: -0.02em;
    text-transform: uppercase;
    white-space: nowrap;
  }

  .slogan :global(.anchor-top) {
    color: var(--ink);
  }

  .slogan :global(.quiet) {
    color: color-mix(in oklab, var(--ink) 74%, var(--paper));
    font-stretch: 74%;
  }

  .slogan :global(.anchor-tip) {
    color: var(--vermilion);
    font-stretch: 86%;
  }

  .wipe-wrap {
    position: relative;
    display: grid;
    width: fit-content;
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
    /* Fit Archivo's uppercase cap-to-baseline ink box (0.686em + round overshoot) inside the 0.84em line box. */
    inset: 0.05em -0.02em 0.07em;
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
    display: block;
    width: fit-content;
    font-stretch: 80%;
    overflow: hidden;
    padding-block: 0.04em;
    margin-block: -0.04em;
  }

  .slide-text {
    display: block;
    will-change: transform, opacity;
  }

  .curtain-text {
    display: block;
    width: fit-content;
    will-change: clip-path, transform, opacity;
  }

  /* In portrait 90° gate, keep the slogan in the unobstructed upper-left paper band above the chevron. */
  @media (width < 680px) and (max-aspect-ratio: 20/23) {
    :global(.site:not([data-back])) .slogan {
      left: 0;
      top: var(--panel-top);
      height: calc(45 * var(--u));
    }

    :global(.site:not([data-back])) .cue {
      left: calc(-4 * var(--u));
      top: calc(0.8 * var(--u));
      bottom: calc(1 * var(--u));
      width: var(--u);
    }

    :global(.site:not([data-back])) .slogan :global(.slogan-line) {
      font-size: calc(12.2 * var(--u));
    }
  }
</style>

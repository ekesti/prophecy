<!--
  @component
  The Full plate in paper, a stencil over the hole and the film, with its
  cuts besides the hole glazed. Outside the index the fill keeps those cuts
  solid ink, as the ground. As the film comes in the fill lifts with it,
  so the cuts frost over as the film passes behind them; as it runs out,
  the fill returns and hides the frost beneath it. Each pane sits behind the opaque paper plate and extends
  slightly under its borders instead of using an SVG clip-path, avoiding
  backdrop-filter edge glow and GPU tile flicker while the film scrolls. The
  hole stays clear.
-->
<script lang="ts">
  import { FULL, PLATE } from '#lib/brand/mark.ts'

  interface Props {
    /**
     * The frost is in place under the fill: in the index, or for a scene.
     */
    glazed: boolean
    /**
     * A scene shows through the cuts: the fill is off for good.
     */
    clear: boolean
    onzoom?: () => void
  }

  let { glazed, clear, onzoom }: Props = $props()
</script>

<div class={['glaze', 'e', 'frost', { glazed }]} aria-hidden="true"></div>
<div class={['glaze', 'sti', 'frost', { glazed }]} aria-hidden="true"></div>
<div class={['glaze', 'e', 'fill', { clear }]} aria-hidden="true"></div>
<div class={['glaze', 'sti', 'fill', { clear }]} aria-hidden="true"></div>

<svg
  class="plate"
  viewBox="0 0 {PLATE.width} {PLATE.height}"
  aria-hidden="true"
>
  <path d={FULL} fill-rule="evenodd" />
</svg>

{#if onzoom}
  <button
    type="button"
    class="zoom-in"
    aria-label="Zoom in on Ekesti"
    onclick={onzoom}
  ></button>
{/if}

<style>
  /* The plate's box: its point (243, 80) at the centre of the screen. */
  .plate,
  .zoom-in {
    position: absolute;
    left: var(--ox);
    top: calc(50cqh - 80 * var(--u));
    width: calc(600 * var(--u));
    height: calc(160 * var(--u));
  }

  .zoom-in {
    cursor: zoom-in;
  }

  .plate {
    fill: var(--paper);
    pointer-events: none;
    transform: translateZ(0);
  }

  /*
    The plate is a stencil: its paper takes the pointer, its cuts let it
    through, to the page in the hole or the film behind it.
  */
  .plate > path {
    pointer-events: visiblePainted;
  }

  .glaze {
    position: absolute;
    pointer-events: none;
  }

  /* Left pane behind the E cut (x 8..128, y 8..152), tucked under the paper. */
  .e {
    left: calc(var(--ox) + 8 * var(--u));
    top: calc(50cqh - 72 * var(--u));
    width: calc(120 * var(--u));
    height: calc(144 * var(--u));
    border-radius: calc(20 * var(--u)) 0 0 calc(8 * var(--u));
  }

  /* Right pane behind ST and I (x 372..594, y 6..154), tucked under the paper. */
  .sti {
    left: calc(var(--ox) + 372 * var(--u));
    top: calc(50cqh - 74 * var(--u));
    width: calc(222 * var(--u));
    height: calc(148 * var(--u));
    border-radius: 0 calc(8 * var(--u)) calc(8 * var(--u)) 0;
  }

  .frost {
    background:
      linear-gradient(115deg, rgb(255 255 255 / 0.025), transparent 40%),
      color-mix(in oklab, var(--paper) 4%, transparent);
    backdrop-filter: blur(10px);
    visibility: hidden;
    /* Kept until the film has run out from behind it (TIMING.unthread). */
    transition: visibility 0s 0.7s;
  }

  .frost.glazed {
    visibility: visible;
    transition: visibility 0s 0s;
  }

  :global(.site.light) .frost {
    backdrop-filter: none;
    background: color-mix(in oklab, var(--ink) 32%, transparent);
  }

  /*
    The fill lifts off the frost as the film comes in behind it, from the
    controller's --film, so the cuts frost over as the film passes.
  */
  .fill {
    background: var(--ink);
    opacity: calc(1 - var(--film, 0));
    transition: opacity 0.15s linear;
  }

  .fill.clear {
    opacity: 0;
    transition-duration: 0.8s;
  }

  @media (prefers-reduced-motion: reduce) {
    .frost,
    .fill {
      transition-duration: 0s;
      transition-delay: 0s;
    }
  }
</style>

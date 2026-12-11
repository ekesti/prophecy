<!--
  @component
  The Full plate in paper, a stencil over the hole and the film, with its
  cuts besides the hole glazed. Outside the index the fill keeps those cuts
  solid ink, as the ground. In the index the frost, a barely tinted sheet
  that blurs what is behind it, comes in once the reel has stepped back, as
  the blur is costly to redraw while the reel scales, and the fill fades off
  it; closing, the fill comes back at once and the frost goes under it. The
  glazing lies under the plate, so the blur takes in only what is behind
  the cuts, never the plate's paper around them. The hole stays clear.
-->
<script lang="ts">
  import { CUTS, FULL, PLATE } from './geometry.ts'

  interface Props {
    /**
     * The index is open: the cuts are frosted.
     */
    glazed: boolean
  }

  let { glazed }: Props = $props()
</script>

<div class={['glaze', 'frost', { glazed }]} aria-hidden="true"></div>
<div class={['glaze', 'fill', { glazed }]} aria-hidden="true"></div>

<svg
  class="plate"
  viewBox="0 0 {PLATE.width} {PLATE.height}"
  aria-hidden="true"
>
  <defs>
    <clipPath id="aperture-cuts" clipPathUnits="objectBoundingBox">
      <path
        d={CUTS}
        transform="scale({1 / PLATE.width} {1 / PLATE.height})"
      />
    </clipPath>
  </defs>
  <path d={FULL} fill-rule="evenodd" />
</svg>

<style>
  /* The plate's box: its point (243, 80) at the centre of the screen. */
  .plate,
  .glaze {
    position: absolute;
    left: calc(50cqw - 243 * var(--u));
    top: calc(50cqh - 80 * var(--u));
    width: calc(600 * var(--u));
    height: calc(160 * var(--u));
    pointer-events: none;
  }

  .plate {
    fill: var(--paper);
  }

  /*
    The plate is a stencil: its paper takes the pointer, its cuts let it
    through, to the page in the hole or the film behind it.
  */
  .plate > path {
    pointer-events: visiblePainted;
  }

  .glaze {
    clip-path: url(#aperture-cuts);
  }

  .frost {
    background:
      linear-gradient(115deg, rgb(255 255 255 / 0.025), transparent 40%),
      color-mix(in oklab, var(--paper) 4%, transparent);
    backdrop-filter: blur(10px);
    visibility: hidden;
    transition: visibility 0s 0.2s;
  }

  .frost.glazed {
    visibility: visible;
    transition: visibility 0s 0.6s;
  }

  .fill {
    background: var(--ink);
    transition: opacity 0.2s var(--respond);
  }

  .fill.glazed {
    opacity: 0;
    transition: opacity 0.45s var(--settle) 0.6s;
  }
</style>

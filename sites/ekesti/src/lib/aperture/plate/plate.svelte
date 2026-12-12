<!--
  @component
  The Full plate in paper, a stencil over the hole and the film, with its
  cuts besides the hole glazed. Outside the index the fill keeps those cuts
  solid ink, as the ground. In the index the fill fades off in lockstep with
  the reel's 0.8 s step-back so the frosted blur lands completely as the
  plate reaches its final position; closing, the fill returns and hides the
  frost beneath it. Each pane sits behind the opaque paper plate and extends
  slightly under its borders instead of using an SVG clip-path, avoiding
  backdrop-filter edge glow and GPU tile flicker while the film scrolls. The
  hole stays clear.
-->
<script lang="ts">
  import { FULL, PLATE } from '#lib/brand/mark.ts'

  interface Props {
    /**
     * The index is open: the cuts are frosted.
     */
    glazed: boolean
  }

  let { glazed }: Props = $props()
</script>

<div class={['glaze', 'e', 'frost', { glazed }]} aria-hidden="true"></div>
<div class={['glaze', 'sti', 'frost', { glazed }]} aria-hidden="true"></div>
<div class={['glaze', 'e', 'fill', { glazed }]} aria-hidden="true"></div>
<div class={['glaze', 'sti', 'fill', { glazed }]} aria-hidden="true"></div>

<svg
  class="plate"
  viewBox="0 0 {PLATE.width} {PLATE.height}"
  aria-hidden="true"
>
  <path d={FULL} fill-rule="evenodd" />
</svg>

<style>
  /* The plate's box: its point (243, 80) at the centre of the screen. */
  .plate {
    position: absolute;
    left: calc(50cqw - 243 * var(--u));
    top: calc(50cqh - 80 * var(--u));
    width: calc(600 * var(--u));
    height: calc(160 * var(--u));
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
    left: calc(50cqw - 235 * var(--u));
    top: calc(50cqh - 72 * var(--u));
    width: calc(120 * var(--u));
    height: calc(144 * var(--u));
    border-radius: calc(20 * var(--u)) 0 0 calc(8 * var(--u));
  }

  /* Right pane behind ST and I (x 372..594, y 6..154), tucked under the paper. */
  .sti {
    left: calc(50cqw + 129 * var(--u));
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
    transition: visibility 0s 0.3s;
  }

  .frost.glazed {
    visibility: visible;
    transition: visibility 0s 0s;
  }

  .fill {
    background: var(--ink);
    transition: opacity 0.3s var(--respond);
  }

  /* Matches TIMING.index (0.8 s) and CURVES.reel so the blur lands with the plate. */
  .fill.glazed {
    opacity: 0;
    transition: opacity 0.8s cubic-bezier(0.55, 0, 0.1, 1);
  }

  @media (prefers-reduced-motion: reduce) {
    .frost,
    .fill {
      transition-duration: 0s;
      transition-delay: 0s;
    }
  }
</style>

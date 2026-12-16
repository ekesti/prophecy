<!--
  @component
  A photograph in hard grey under a halftone, cut square, with crop marks
  at its corners and a caption. On hover the picture comes a little
  closer and the crop marks close in on it.
-->
<script lang="ts">
  import { hover, parts } from './motion.ts'

  import './presets.css'

  interface Props {
    photo: string
    caption: string
  }

  let { photo, caption }: Props = $props()
</script>

<figure
  class="preset photo"
  {@attach hover((gsap, node) =>
    gsap
      .timeline({ defaults: { duration: 0.5, ease: 'power3.out' } })
      .to(parts(node, 'marks'), { scale: 0.9 }, 0)
      .to(parts(node, 'picture'), { scale: 1.1 }, 0),
  )}
>
  <div class="print">
    <img src={photo} alt="" data-part="picture" />
  </div>
  <div class="marks" data-part="marks" aria-hidden="true">
    {#each ['tl', 'tr', 'bl', 'br'] as corner (corner)}
      <span class="mark {corner}"></span>
    {/each}
  </div>
  <figcaption class="caption small">{caption}</figcaption>
</figure>

<style>
  .photo {
    border-radius: 0.25rem;
    background: var(--ink);
  }

  .print {
    position: absolute;
    inset: 0;
    mask: radial-gradient(circle, #000 55%, #0006 62%) 0 0 / 4px 4px;
  }

  img {
    display: block;
    width: 100%;
    height: 100%;
    object-fit: cover;
    filter: grayscale(1) contrast(1.5) brightness(0.85);
  }

  .marks {
    position: absolute;
    inset: 4cqmin;
    pointer-events: none;
    filter: drop-shadow(0 0 1px var(--ink));
  }

  .mark {
    position: absolute;
    width: 9cqmin;
    aspect-ratio: 1;
    border: 0 solid var(--paper);
  }

  .tl {
    top: 0;
    left: 0;
    border-width: 1.5px 0 0 1.5px;
  }

  .tr {
    top: 0;
    right: 0;
    border-width: 1.5px 1.5px 0 0;
  }

  .bl {
    bottom: 0;
    left: 0;
    border-width: 0 0 1.5px 1.5px;
  }

  .br {
    right: 0;
    bottom: 0;
    border-width: 0 1.5px 1.5px 0;
  }

  .caption {
    position: absolute;
    left: 11cqw;
    bottom: 11cqh;
    padding: 0.15em 0.45em;
    background: var(--ink);
    color: var(--on-ink);
    white-space: nowrap;
  }

  @container (width < 8rem) {
    .caption {
      display: none;
    }
  }
</style>

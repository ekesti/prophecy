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
      .to(parts(node, 'mark'), { scale: 0.8 }, 0)
      .to(parts(node, 'picture'), { scale: 1.06 }, 0),
  )}
>
  <img src={photo} alt="" data-part="picture" />
  <div class="marks" aria-hidden="true">
    {#each ['tl', 'tr', 'bl', 'br'] as corner (corner)}
      <span class="mark {corner}" data-part="mark"></span>
    {/each}
  </div>
  <figcaption class="caption small">{caption}</figcaption>
</figure>

<style>
  .photo {
    border-radius: 0.25rem;
    background: var(--ink);
  }

  img {
    position: absolute;
    inset: 0;
    width: 100%;
    height: 100%;
    object-fit: cover;
    filter: grayscale(1) contrast(1.5) brightness(0.85);
    mask: radial-gradient(circle, #000 55%, #0006 62%) 0 0 / 4px 4px;
  }

  .marks {
    position: absolute;
    inset: 0.5rem;
    z-index: 1;
  }

  .mark {
    position: absolute;
    width: 0.875rem;
    height: 0.875rem;
    border: 0 solid var(--paper);
  }

  .tl {
    top: 0;
    left: 0;
    border-width: 1.5px 0 0 1.5px;
    transform-origin: 0 0;
  }

  .tr {
    top: 0;
    right: 0;
    border-width: 1.5px 1.5px 0 0;
    transform-origin: 100% 0;
  }

  .bl {
    bottom: 0;
    left: 0;
    border-width: 0 0 1.5px 1.5px;
    transform-origin: 0 100%;
  }

  .br {
    right: 0;
    bottom: 0;
    border-width: 0 1.5px 1.5px 0;
    transform-origin: 100% 100%;
  }

  .caption {
    position: absolute;
    left: 0.875rem;
    bottom: 0.875rem;
    z-index: 1;
    padding: 0.15em 0.45em;
    background: var(--ink);
    color: var(--on-ink);
  }
</style>

<script lang="ts">
  import type { Frame } from '#lib/aperture/frames/frames.ts'
  import { desktop_effects } from '#lib/aperture/motion/effects.ts'
  import { use_surface } from '#lib/aperture/surface.svelte.ts'
  import Glyphs from '#lib/station/glyphs.svelte'

  import Landscape from './landscape.svelte'
  import Observer from './observer.svelte'
  import { type Observation, use_observations } from './observer.ts'

  interface Props {
    frame: Frame
    observations?: readonly Observation[]
    hidden?: boolean
  }

  let { frame, observations, hidden = false }: Props = $props()
  const surface = use_surface()
  const fallback_observations = use_observations()
  const feed = $derived(observations ?? fallback_observations)
  const canvas = $derived(!hidden && surface.view === 'canvas')
  const still_log = $derived(
    hidden || (surface.view === 'film' && !desktop_effects.current),
  )
  let index = $state(0)
</script>

<article
  class="ecology"
  class:still={hidden}
  style:--signal={frame.section ? frame.accent.on_ink : '#ed7044'}
  aria-hidden={hidden || undefined}
>
  {#if !hidden}
    <h1 class="visually-hidden">Ekesti Labs — {frame.title}</h1>
  {/if}
  <div data-figure>
    <Landscape scene={frame.scene} {index} still={hidden} />
  </div>
  <header>
    <p>{frame.note}</p>
    <Glyphs text={frame.glyphs} />
  </header>
  <footer class:log={!frame.section}>
    {#if !frame.section && feed.length > 0}
      <Observer
        observations={feed}
        still={still_log}
        {canvas}
        onsite={(site) => {
          index = site
        }}
      />
    {/if}
    <div class="caption">
      <div class="entry">
        <span class="title">{frame.section ? frame.title : frame.name}</span
        >
        {#if frame.section}
          <p>{frame.lead}</p>
        {/if}
      </div>
      <span class="edition">{frame.number}</span>
    </div>
  </footer>
</article>

<style>
  .ecology {
    position: absolute;
    inset: 0;
    overflow: hidden;
    color: var(--paper);
    background: var(--ink);
  }

  [data-figure] {
    position: absolute;
    inset: 0;
  }

  header,
  footer {
    position: absolute;
    left: calc(55 * var(--u));
    right: calc(9 * var(--u));
    display: flex;
    align-items: center;
    justify-content: space-between;
  }

  header {
    top: calc(8 * var(--u));
    font: 600 calc(2.75 * var(--u)) / 1 var(--grotesk);
    letter-spacing: 0.07em;
    text-transform: uppercase;
  }

  header p::before {
    content: '▸';
    margin-right: 0.5em;
    color: var(--signal);
  }

  header :global(.glyphs) {
    height: 0.72em;
    opacity: 0.6;
  }

  footer {
    bottom: calc(9 * var(--u));
    border-top: 1px solid color-mix(in oklab, var(--paper) 32%, transparent);
    padding-top: calc(3.5 * var(--u));
  }

  footer.log {
    border-top: 0;
    padding-top: 0;
  }

  .caption {
    display: contents;
  }

  .log .caption {
    display: none;
  }

  .title {
    display: inline-flex;
    align-items: center;
    gap: 0.22em;
    font: 830 calc(7.8 * var(--u)) / 1 var(--grotesk);
    font-stretch: 75%;
    text-transform: uppercase;
    letter-spacing: -0.02em;
  }

  .edition {
    color: var(--signal);
    font: 750 calc(7.8 * var(--u)) / 1 var(--grotesk);
    font-stretch: 68%;
  }

  .entry p {
    margin-top: calc(1 * var(--u));
    font: 480 calc(3.25 * var(--u)) / 1.25 var(--grotesk);
    color: var(--on-ink-2);
  }

  .ecology:not(.still) :is(header, footer) {
    opacity: var(--lettering, 1);
  }

  @container aperture (width < 800px) or (height < 580px) {
    header {
      font-size: calc(3.7 * var(--u));
    }

    footer {
      bottom: calc(6 * var(--u));
    }

    .entry p {
      font-size: calc(4.25 * var(--u));
    }
  }

  @container aperture (width < 560px) or (height < 410px) {
    header {
      top: calc(6 * var(--u));
      font-size: calc(4.6 * var(--u));
      letter-spacing: 0.02em;
    }

    header :global(.glyphs),
    .entry p {
      display: none;
    }

    footer {
      left: calc(51 * var(--u));
      right: calc(4 * var(--u));
      bottom: calc(3 * var(--u));
      padding-top: calc(2 * var(--u));
    }

    .title {
      height: calc(22 * var(--u));
      font-size: calc(9 * var(--u));
      font-stretch: 70%;
    }
  }

  /* In portrait 90° gate, the chevron sits at the top edge so header and footer span the full vertical hole width. */
  @media (width < 680px) and (max-aspect-ratio: 20/23) {
    .ecology:not(.still) {
      overflow: visible;
    }

    .ecology:not(.still) [data-figure] {
      --bleed: calc(0.5 * sin(2 * var(--plate-rot)));
      inset: 50% auto auto 50%;
      width: calc(164 * var(--u));
      height: calc(136 * var(--u));
      translate: -50% calc(-50% + 13 * var(--u) * var(--portrait-gate));
      scale: calc(1 + var(--portrait-gate) / 68 + var(--bleed));
      will-change: transform;
    }

    :global(.site:not([data-back])) .ecology:not(.still) header {
      top: calc(27 * var(--u));
      inset-inline: 0;
      justify-content: center;
      font-size: calc(5 * var(--u));
      font-stretch: 82%;
      letter-spacing: 0.05em;
    }

    header :global(.glyphs) {
      display: none;
    }

    :global(.site:not([data-back])) .ecology:not(.still) footer {
      left: calc(6 * var(--u));
      right: calc(6 * var(--u));
      bottom: calc(6 * var(--u));
      padding-top: calc(4 * var(--u));
    }

    :global(.site:not([data-back]))
      .ecology:not(.still)
      :is(.title, .edition) {
      height: auto;
      font-size: calc(12 * var(--u));
    }

    :global(.site:not([data-back])) .ecology:not(.still) .entry p {
      display: block;
      font-size: calc(5.5 * var(--u));
    }

    .still header,
    :global(.site[data-back]) header {
      top: calc(7 * var(--u));
      font-size: calc(6.5 * var(--u));
      font-stretch: 78%;
    }

    .still footer,
    :global(.site[data-back]) footer {
      inset: auto calc(6 * var(--u)) calc(6 * var(--u)) calc(55 * var(--u));
      padding-top: calc(4 * var(--u));
      border-top: 1px solid
        color-mix(in oklab, var(--paper) 32%, transparent);
    }

    .still .log .caption,
    :global(.site[data-back]) .log .caption {
      display: contents;
    }

    .still .log :global(.terminal),
    :global(.site[data-back]) .log :global(.terminal) {
      display: none;
    }

    .entry p {
      display: none;
    }

    .title,
    .edition {
      height: auto;
      font-size: calc(13 * var(--u));
    }
  }
</style>

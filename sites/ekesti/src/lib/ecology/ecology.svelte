<script lang="ts">
  import type { Frame } from '#lib/aperture/frames/frames.ts'
  import { use_surface } from '#lib/aperture/surface.svelte.ts'
  import Glyphs from '#lib/station/glyphs.svelte'

  import Landscape from './landscape.svelte'
  import Observer from './observer.svelte'

  interface Props {
    frame: Frame
    hidden?: boolean
  }

  let { frame, hidden = false }: Props = $props()
  const surface = use_surface()
  const canvas = $derived(!hidden && surface.view === 'canvas')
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
  <Landscape scene={frame.scene} {index} still={hidden} />
  <header>
    <p>{frame.note}</p>
    <Glyphs text="open systems" />
  </header>
  <footer class:log={!frame.section}>
    {#if frame.section}
      <div class="entry">
        <span class="title">{frame.title}</span>
        <p>{frame.lead}</p>
      </div>
      <span class="edition">{frame.number}</span>
    {:else}
      <Observer
        still={hidden}
        {canvas}
        onsite={(site) => {
          index = site
        }}
      />
    {/if}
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
</style>

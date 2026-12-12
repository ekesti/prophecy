<script lang="ts">
  import ArrowRight from '@lucide/svelte/icons/arrow-right'

  import type { Frame } from '#lib/aperture/frames/frames.ts'
  import Glyphs from '#lib/station/glyphs.svelte'

  import Landscape from './landscape.svelte'

  interface Props {
    frame: Frame
    hidden?: boolean
  }

  let { frame, hidden = false }: Props = $props()
  let index = $state(0)
  const item = $derived(frame.items[index])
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
  <footer>
    {#if frame.section}
      <div class="entry">
        <span class="title">{frame.title}</span>
        <p>{frame.lead}</p>
      </div>
      <span class="edition">{frame.number}</span>
    {:else}
      {@render notes()}
    {/if}
  </footer>
</article>

{#snippet notes()}
  <div aria-live={hidden ? undefined : 'polite'}>
    {#key item}
      <div class="entry">
        <svelte:element
          this={hidden ? 'span' : 'a'}
          class="title"
          href={hidden ? undefined : item.href}
        >
          {item.name}
          <ArrowRight size="0.68em" aria-hidden="true" />
        </svelte:element>
        <p>{item.detail}</p>
      </div>
    {/key}
  </div>
  <div class="selector" role="group" aria-label="Field notes">
    {#each frame.items as entry, number (entry.name)}
      {@const classes = ['keyline', { current: index === number }]}
      {#if hidden}
        <span class={classes}>0{number + 1}</span>
      {:else}
        <button
          type="button"
          aria-pressed={index === number}
          aria-label="0{number + 1} {entry.name}"
          class={classes}
          onclick={() => (index = number)}
        >
          0{number + 1}
        </button>
      {/if}
    {/each}
  </div>
{/snippet}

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

  .title {
    display: inline-flex;
    align-items: center;
    gap: 0.22em;
    font: 830 calc(7.8 * var(--u)) / 1 var(--grotesk);
    font-stretch: 75%;
    text-transform: uppercase;
    letter-spacing: -0.02em;
  }

  .title :global(svg) {
    color: var(--signal);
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

  .selector {
    display: flex;
    align-self: stretch;
    margin-top: calc(-3.5 * var(--u) - 1px);
  }

  .keyline {
    position: relative;
    display: grid;
    place-items: center;
    width: calc(10.5 * var(--u));
    color: var(--on-ink-2);
    font: 620 calc(3.3 * var(--u)) / 1 var(--grotesk);
    font-variant-numeric: tabular-nums;
  }

  .keyline::before {
    content: '';
    position: absolute;
    inset: 0 10% auto;
    height: calc(0.8 * var(--u));
    background: currentColor;
    scale: 0 1;
  }

  .current,
  a.title:is(:hover, :focus-visible) {
    color: var(--signal);
  }

  button.keyline:not(.current):is(:hover, :focus-visible) {
    color: var(--paper);
  }

  .current::before,
  button.keyline:is(:hover, :focus-visible)::before {
    scale: 1;
  }

  @container aperture (width < 800px) or (height < 580px) {
    header {
      font-size: calc(3.7 * var(--u));
    }

    footer {
      bottom: calc(6 * var(--u));
    }

    .keyline {
      width: calc(13 * var(--u));
      font-size: calc(4.6 * var(--u));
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
      padding-top: 0;
    }

    .selector {
      margin-top: -1px;
    }

    .keyline {
      width: calc(19.5 * var(--u));
      height: calc(22 * var(--u));
      font-size: calc(6.25 * var(--u));
    }

    .title {
      height: calc(22 * var(--u));
      font-size: calc(9 * var(--u));
      font-stretch: 70%;
    }
  }

  @media (prefers-reduced-motion: no-preference) {
    .ecology:not(.still) .entry {
      animation: develop 420ms var(--settle);
    }

    .title :global(svg) {
      transition: translate 320ms var(--respond);
    }

    .keyline::before {
      transition: scale 320ms var(--respond);
    }

    a.title:is(:hover, :focus-visible) :global(svg) {
      translate: 18% 0;
    }
  }

  @keyframes develop {
    from {
      opacity: 0;
      translate: 0 0.45em;
    }
  }
</style>

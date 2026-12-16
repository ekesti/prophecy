<!--
  @component
  The film: every frame as a still of its page, on 35 mm stock with its
  leader and tail, laid out from the frame in the gate. It runs behind the
  plate, so the gate shows only the frame in it; the rest is seen in the
  index. The page's own frame is left hollow: the page in the hole rides
  in it as the film runs, so it is never drawn twice.
-->
<script lang="ts">
  import { strings } from '@ekesti/prophecy/runtime'

  import type { Frame } from '../frames/frames.ts'
  import { FILM } from './geometry.ts'
  import Page from './page.svelte'

  const t = strings('film', {
    nav: 'Frames',
  })

  interface Props {
    frames: readonly Frame[]
    /**
     * The page's own frame, in the gate when the film is at rest.
     */
    frame: Frame
    /**
     * The index is open: the film can be used.
     */
    open: boolean
    onchoose: (frame: Frame) => void
    element?: HTMLElement
  }

  let {
    frames,
    frame,
    open,
    onchoose,
    element = $bindable(),
  }: Props = $props()
</script>

{#snippet leader(mark: 'Start' | 'End', stock: string)}
  <div class="leader" class:tail={mark === 'End'}>
    <span class="registration" aria-hidden="true">{mark}</span>
    <span class="print">{stock}</span>
  </div>
{/snippet}

<nav
  id="aperture-film"
  class="strip"
  bind:this={element}
  aria-label={t.nav()}
  inert={!open}
  style:--rail={FILM.rail}
  style:--line={FILM.line}
  style:--pitch={FILM.pitch}
  style:--lead={FILM.lead}
  style:--at={Math.max(
    0,
    frames.findIndex((item) => item.section === frame.section),
  )}
>
  {@render leader('Start', 'PRINT01')}
  {#each frames as item (item.section)}
    {@const active = item.section === frame.section}
    <a
      class="cel"
      href={item.path}
      aria-current={active ? 'page' : undefined}
      onclick={(event) => {
        event.preventDefault()
        onchoose(item)
      }}
    >
      <!-- The page's own frame is hollow: the page itself rides in it. -->
      {#if !active}
        {#if item.still === undefined}
          <Page frame={item} hidden />
        {:else if item.still}
          <item.still frame={item} hidden />
        {/if}
      {/if}
      <span class="edge code" aria-hidden="true">▸ {item.number}</span>
      <span class="edge stock" aria-hidden="true">PRINT{item.number}</span>
      <span class="visually-hidden">{item.number} {item.name}</span>
    </a>
  {/each}
  {@render leader('End', 'PRINT03')}
</nav>

<style>
  /*
    The film strip, on 35 mm proportions: dark grey stock, shaded across its
    width so it reads as a curved strip, with a little grain, a rail either
    side punched with perforations (one on each frame line, three along each
    frame), and edge print between them. Its top is set so the frame in the
    gate (--at) sits in the hole's box.
  */
  .strip {
    --film: color-mix(
      in oklab,
      color-mix(in oklab, white 4%, var(--ink)) 88%,
      transparent
    );
    /* Each perforation drawn in the ground's ink (#171614), with a lit lip below. */
    --perf: url("data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' viewBox='0 0 30 38' preserveAspectRatio='none'%3E%3Cpath d='M9.5 13.5H20.5A2.5 2.5 0 0 1 23 16V22A2.5 2.5 0 0 1 20.5 24.5H9.5A2.5 2.5 0 0 1 7 22V16A2.5 2.5 0 0 1 9.5 13.5Z' fill='%23171614'/%3E%3Cpath d='M7.6 24.2Q8.6 25.4 10 25.4H20Q21.4 25.4 22.4 24.2' fill='none' stroke='%23fff' stroke-opacity='0.16' stroke-width='0.7'/%3E%3C/svg%3E");
    --grain: url("data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' width='180' height='180'%3E%3Cfilter id='g'%3E%3CfeTurbulence type='fractalNoise' baseFrequency='0.8' numOctaves='2' stitchTiles='stitch'/%3E%3CfeColorMatrix values='0 0 0 0 1 0 0 0 0 1 0 0 0 0 1 0 0 0 0.14 0'/%3E%3C/filter%3E%3Crect width='100%25' height='100%25' filter='url(%23g)'/%3E%3C/svg%3E");
    --perf-y: calc((var(--lead) + var(--line) / 2 - 19) * var(--u));
    --perf-size: calc(var(--rail) * var(--u))
      calc(var(--pitch) / 4 * var(--u));
    position: absolute;
    left: calc(var(--ox) + (198 - var(--rail)) * var(--u));
    top: calc(
      50cqh - (68 + var(--lead) + var(--line) + var(--at) * var(--pitch)) *
        var(--u)
    );
    width: calc((164 + 2 * var(--rail)) * var(--u));
    display: flex;
    flex-direction: column;
    gap: calc(var(--line) * var(--u));
    padding-inline: calc(var(--rail) * var(--u));
    background:
      var(--perf) 0 var(--perf-y) / var(--perf-size) repeat-y,
      var(--perf) 100% var(--perf-y) / var(--perf-size) repeat-y,
      var(--grain) 0 0 / 180px,
      linear-gradient(
        90deg,
        rgb(0 0 0 / 0.4),
        rgb(255 255 255 / 0.03) 3%,
        transparent 9%,
        rgb(255 255 255 / 0.045) 50%,
        transparent 91%,
        rgb(255 255 255 / 0.03) 97%,
        rgb(0 0 0 / 0.4)
      ),
      var(--film);
    visibility: hidden;
    /* A layer of its own: running it never repaints the body. */
    will-change: transform;
  }

  :global(.site.light) .strip {
    --grain: none;
  }

  /* Leader and tail: bare stock, printed where they meet the first and last frames. */
  .leader {
    flex: none;
    display: flex;
    flex-direction: column;
    justify-content: flex-end;
    align-items: center;
    height: calc(var(--lead) * var(--u));
    padding-block: calc(10 * var(--u));
  }

  .tail {
    flex-direction: column-reverse;
  }

  .print {
    font: 500 calc(5.75 * var(--u)) / 1.2 var(--grotesk);
    color: color-mix(in oklab, var(--paper) 45%, transparent);
  }

  .registration {
    --rule: color-mix(in oklab, var(--paper) 26%, transparent);
    display: grid;
    place-items: center;
    width: 100%;
    height: calc(136 * var(--u));
    margin-block: calc(12 * var(--u));
    border-block: 1px solid var(--rule);
    background:
      linear-gradient(var(--rule), var(--rule)) center / 1px 100% no-repeat,
      linear-gradient(var(--rule), var(--rule)) center / 100% 1px no-repeat,
      radial-gradient(
        circle closest-side,
        transparent 80%,
        var(--rule) 80% 81%,
        transparent 81% 90%,
        var(--rule) 90% 91%,
        transparent 91%
      );
    font: 900 calc(25 * var(--u)) / 1 var(--grotesk);
    font-stretch: 62%;
    color: color-mix(in oklab, var(--paper) 60%, transparent);
    text-transform: uppercase;
  }

  @media (width < 680px) and (max-aspect-ratio: 20/23) {
    .print {
      font-size: calc(8 * var(--u));
      letter-spacing: 0.12em;
    }
  }

  /*
    A frame: the hole's box, printed with its page as the page is printed in
    the hole, on the same flat ink, so the page and its frame are one
    picture when the hole hands over between them.
  */
  .cel {
    position: relative;
    flex: none;
    height: calc(136 * var(--u));
    border-radius: calc(3 * var(--u));
    background: var(--ink);
    color: var(--on-ink);
  }

  /* A clear ring at the plate's scale. */
  .cel:focus-visible {
    outline: calc(1.5 * var(--u)) solid var(--vermilion);
    outline-offset: calc(1 * var(--u));
  }

  /*
    Edge print, in the rails between the first and second perforations
    along each frame: the frame's number by an arrow, as on cine stock, and
    the stock's name.
  */
  .edge {
    position: absolute;
    top: calc(35.5 * var(--u));
    display: grid;
    place-items: center;
    width: calc(var(--rail) * var(--u));
    height: calc(27 * var(--u));
    font: 500 calc(6.9 * var(--u)) / 1.2 var(--grotesk);
    writing-mode: vertical-rl;
    white-space: nowrap;
  }

  .code {
    left: calc(-1 * var(--rail) * var(--u));
    color: var(--vermilion-on-ink);
  }

  .stock {
    right: calc(-1 * var(--rail) * var(--u));
    color: color-mix(in oklab, var(--paper) 42%, transparent);
  }
</style>

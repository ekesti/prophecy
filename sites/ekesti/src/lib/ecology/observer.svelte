<!--
  @component
  Automatic field-observation terminal for the root E area: smoothly scrolls
  numbered observation lines upward through a top fade mask so older lines
  are pushed out cleanly without ever jumping, while steering the landscape
  reticle marker (`01` / `02` / `03`).
-->
<script lang="ts">
  import { strings } from '@ekesti/prophecy/runtime'
  import { untrack } from 'svelte'
  import type { Attachment } from 'svelte/attachments'
  import { prefersReducedMotion } from 'svelte/motion'

  import {
    type FeedState,
    type Observation,
    SCROLL_MS,
    initial_feed,
    run_observer,
  } from './observer.ts'

  const t = strings('observer', {
    log: 'Field observation log',
  })

  interface Props {
    observations: readonly Observation[]
    still?: boolean
    /**
     * Plate is stepped back into the canvas overview: pause the live feed
     * and redact each line into a crisp spoiler block (white on the upper
     * two lines, accent on the clearest active line).
     */
    canvas?: boolean
    onsite?: (site: 0 | 1 | 2) => void
  }

  let {
    observations,
    still = false,
    canvas = false,
    onsite,
  }: Props = $props()

  let feed = $state<FeedState>(untrack(() => initial_feed(observations)))
  const paused = $derived(still || canvas || prefersReducedMotion.current)

  const observe: Attachment<HTMLElement> = () =>
    run_observer(
      observations,
      (next) => {
        feed = next
      },
      (site) => {
        onsite?.(site)
      },
      untrack(() => feed),
    )

  function format_num(id: number): string {
    return String(id + 1).padStart(2, '0')
  }
</script>

<div
  class={['terminal', { canvas }]}
  data-settle
  style:--scroll="{SCROLL_MS}ms"
  aria-live={still || canvas ? undefined : 'polite'}
  aria-label={t.log()}
  {@attach paused ? undefined : observe}
>
  <div class={['track', { shifting: feed.shifting }]}>
    {#each feed.rows as row, index (row.id)}
      {@const active = index === feed.rows.length - 1}
      <div class={['line', { active }]} style:--delay="{index * 55}ms">
        <span class="num">{format_num(row.id)}</span>
        <span class="sep" aria-hidden="true">▸</span>
        <span class="msg">
          {row.text}{#if active && !still && !canvas}<span
              class="caret"
              aria-hidden="true"
            ></span>{/if}
        </span>
        <span class={['status', { ready: Boolean(row.status) }]}
          >{row.status}</span
        >
      </div>
    {/each}
  </div>
</div>

<style>
  .terminal {
    --row-h: calc(4.6 * var(--u));
    width: 100%;
    height: calc(3 * var(--row-h));
    overflow: hidden;
    font:
      500 calc(2.4 * var(--u)) / 1.45 ui-monospace,
      'SFMono-Regular',
      Menlo,
      Consolas,
      monospace;
    letter-spacing: 0.015em;
    font-variant-numeric: tabular-nums;
    mask-image: linear-gradient(
      to bottom,
      transparent 0%,
      rgb(0 0 0 / 0.22) 18%,
      rgb(0 0 0 / 0.68) 52%,
      #000 78%
    );
  }

  .track {
    display: flex;
    flex-direction: column;
    transform: translateY(0);
    will-change: transform;
  }

  .track.shifting {
    transform: translateY(calc(-1 * var(--row-h)));
    transition: transform var(--scroll) var(--settle);
  }

  .line {
    position: relative;
    height: var(--row-h);
    display: grid;
    grid-template-columns: auto auto 1fr auto;
    align-items: center;
    gap: calc(1.5 * var(--u));
    color: color-mix(in oklab, var(--paper) 78%, transparent);
    transition: color 360ms var(--settle);
  }

  .line::after {
    content: '';
    position: absolute;
    inset: 0.28em 0 0.26em;
    background: var(--paper);
    transform-origin: 100% 50%;
    transform: scaleX(0);
    pointer-events: none;
  }

  .active::after {
    background: var(--signal);
  }

  .canvas .line > :is(.num, .sep, .msg, .status) {
    opacity: 0;
  }

  .canvas .line::after {
    transform-origin: 0% 50%;
    transform: scaleX(1);
  }

  .active {
    color: var(--paper);
  }

  .num {
    color: color-mix(in oklab, var(--paper) 46%, transparent);
    transition: color 360ms var(--settle);
  }

  .sep {
    font-size: 0.8em;
    color: color-mix(in oklab, var(--paper) 28%, transparent);
    transition: color 360ms var(--settle);
  }

  .active .num,
  .active .sep {
    color: var(--signal);
  }

  .msg {
    min-width: 0;
    padding-block: 0.14em;
    overflow: hidden;
    text-overflow: ellipsis;
    white-space: nowrap;
  }

  .status {
    font-size: 0.82em;
    letter-spacing: 0.09em;
    color: color-mix(in oklab, var(--paper) 40%, transparent);
    opacity: 0;
    transition:
      opacity 240ms var(--settle),
      color 360ms var(--settle);
  }

  .status.ready {
    opacity: 1;
  }

  .active .status {
    color: color-mix(in oklab, var(--signal) 82%, var(--paper));
  }

  .caret {
    display: inline-block;
    width: 0.48em;
    height: 0.9em;
    margin-left: 0.3em;
    vertical-align: -0.14em;
    background: var(--signal);
    animation: blink 1.05s steps(1, end) infinite;
  }

  @container aperture (width < 800px) or (height < 580px) {
    .terminal {
      --row-h: calc(5.6 * var(--u));
      font-size: calc(3.1 * var(--u));
    }
  }

  @container aperture (width < 560px) or (height < 410px) {
    .terminal {
      --row-h: calc(7 * var(--u));
      font-size: calc(4 * var(--u));
    }

    .line {
      grid-template-columns: auto 1fr;
    }

    .sep,
    .status {
      display: none;
    }
  }

  @media (width < 680px) and (max-aspect-ratio: 20/23) {
    :global(.site:not([data-back]) .reel) .terminal {
      --row-h: calc(7.8 * var(--u));
      font-size: calc(5 * var(--u));
      letter-spacing: 0;
      mask-image: linear-gradient(#0005, #000 82%);
    }

    .line::after {
      display: none;
    }

    .canvas .line > :is(.num, .msg) {
      opacity: 1;
    }

    .line {
      grid-template-columns: auto 1fr;
      gap: calc(2.5 * var(--u));
    }

    .sep,
    .status {
      display: none;
    }
  }

  @media (prefers-reduced-motion: no-preference) and (hover: hover) {
    .line > * {
      transition:
        opacity 150ms ease 80ms,
        color 360ms var(--settle);
    }

    .canvas .line > * {
      transition: opacity 160ms ease calc(var(--delay, 0ms) + 120ms);
    }

    .line::after {
      transition: transform 380ms var(--respond) var(--delay, 0ms);
    }

    .canvas .line::after {
      transition: transform 420ms var(--respond) var(--delay, 0ms);
    }
  }

  @media (prefers-reduced-motion: reduce) {
    .track.shifting {
      transition: none;
    }

    .caret {
      animation: none;
      opacity: 0.7;
    }
  }

  @keyframes blink {
    50% {
      opacity: 0;
    }
  }
</style>

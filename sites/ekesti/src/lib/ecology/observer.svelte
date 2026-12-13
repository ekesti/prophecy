<!--
  @component
  Automatic field-observation terminal for the root E area: smoothly scrolls
  numbered observation lines upward through a top fade mask so older lines
  are pushed out cleanly without ever jumping, while steering the landscape
  reticle marker (`01` / `02` / `03`).
-->
<script lang="ts">
  import type { Attachment } from 'svelte/attachments'
  import { prefersReducedMotion } from 'svelte/motion'

  import {
    type FeedState,
    SCROLL_MS,
    initial_feed,
    run_observer,
  } from './observer.ts'

  interface Props {
    still?: boolean
    onsite?: (site: 0 | 1 | 2) => void
  }

  let { still = false, onsite }: Props = $props()

  let feed = $state<FeedState>(initial_feed())
  const paused = $derived(still || prefersReducedMotion.current)

  const observe: Attachment<HTMLElement> = () =>
    run_observer(
      (next) => {
        feed = next
      },
      (site) => {
        onsite?.(site)
      },
    )

  function format_num(id: number): string {
    return String(id + 1).padStart(2, '0')
  }
</script>

<div
  class="terminal"
  data-settle
  style:--scroll="{SCROLL_MS}ms"
  aria-live={still ? undefined : 'polite'}
  aria-label="Field observation log"
  {@attach paused ? undefined : observe}
>
  <div class={['track', { shifting: feed.shifting }]}>
    {#each feed.rows as row, index (row.id)}
      {@const active = index === feed.rows.length - 1}
      <div class={['line', { active }]}>
        <span class="num">{format_num(row.id)}</span>
        <span class="sep" aria-hidden="true">▸</span>
        <span class="msg">
          {row.text}{#if active && !still}<span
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
    height: var(--row-h);
    display: grid;
    grid-template-columns: auto auto 1fr auto;
    align-items: center;
    gap: calc(1.5 * var(--u));
    color: color-mix(in oklab, var(--paper) 78%, transparent);
    transition: color 360ms var(--settle);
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
      height: calc(2 * var(--row-h));
      font-size: calc(4 * var(--u));
    }

    .sep,
    .status {
      display: none;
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

<!--
  @component
  Three-tier danmu-style right-to-left looping stream: from bottom to top,
  solid, outline, and faint-outline display text drifting at staggered speeds
  and phases. Uses soft edge vignettes instead of `mask-image` so it
  composites cleanly inside Bayer-dithered canvas transitions.
-->
<script lang="ts">
  import './presets.css'

  interface Props {
    line: string
    lines?: readonly [string, string, string]
    credit: string
  }

  let { line, lines, credit }: Props = $props()

  const tracks = $derived(
    lines ?? [
      `${line} · ${line} ·`,
      `${line} · ${line} ·`,
      `${line} · ${line} ·`,
    ],
  )
</script>

<figure class="preset marquee" aria-label={line}>
  <header class="head">
    <span class="small">{credit}</span>
    <span class="mark" aria-hidden="true"></span>
  </header>

  <div class="danmu" aria-hidden="true">
    <div class="row faint" style:--dur="28s" style:--phase="-7s">
      <div class="rail">
        {#each [0, 1] as copy (copy)}
          <span class="run">{tracks[0]}</span>
        {/each}
      </div>
    </div>

    <div class="row outline" style:--dur="22s" style:--phase="-13s">
      <div class="rail">
        {#each [0, 1] as copy (copy)}
          <span class="run">{tracks[1]}</span>
        {/each}
      </div>
    </div>

    <div class="row solid" style:--dur="17s" style:--phase="-3s">
      <div class="rail">
        {#each [0, 1] as copy (copy)}
          <span class="run">{tracks[2]}</span>
        {/each}
      </div>
    </div>
  </div>
</figure>

<style>
  .marquee {
    padding: var(--pad);
    background: var(--panel);
    box-shadow: inset 0 0 0 1px var(--line);
  }

  .head {
    display: flex;
    align-items: center;
    justify-content: space-between;
  }

  .mark {
    width: 0.45em;
    height: 0.7em;
    margin-right: 0.7em;
    background: var(--accent);
    box-shadow: 0.65em 0 var(--accent);
    transform: skewX(-18deg);
  }

  .danmu {
    position: relative;
    flex: 1;
    min-height: 0;
    margin-inline: calc(-1 * var(--pad));
    display: flex;
    flex-direction: column;
    justify-content: space-evenly;
    overflow: hidden;
  }

  .danmu::before,
  .danmu::after {
    content: '';
    position: absolute;
    inset-block: 0;
    width: clamp(1rem, 7cqw, 2.5rem);
    z-index: 2;
    pointer-events: none;
  }

  .danmu::before {
    left: 0;
    background: linear-gradient(to right, var(--panel), transparent);
  }

  .danmu::after {
    right: 0;
    background: linear-gradient(to left, var(--panel), transparent);
  }

  .row {
    flex: 1;
    min-height: 0;
    display: flex;
    align-items: center;
    overflow: hidden;
    font: 800 min(17cqh, 8.5cqw) / 1.05 var(--grotesk);
    font-stretch: 78%;
    letter-spacing: -0.015em;
    text-transform: uppercase;
    white-space: nowrap;
  }

  .rail {
    display: flex;
    width: max-content;
    will-change: transform;
  }

  .run {
    display: inline-flex;
    align-items: center;
    padding-right: 0.55em;
  }

  .faint .run {
    color: transparent;
    -webkit-text-stroke: 1.1px
      color-mix(in oklab, var(--paper) 34%, transparent);
  }

  .outline .run {
    color: transparent;
    -webkit-text-stroke: 1.2px
      color-mix(in oklab, var(--paper) 68%, transparent);
  }

  .solid .run {
    color: var(--paper);
  }

  @container (height < 8rem) {
    .head,
    .faint {
      display: none;
    }

    .row {
      font-size: min(26cqh, 7.2cqw);
    }
  }

  @container piece (height < 7rem) {
    .marquee {
      padding-block: 0.25rem;
    }

    .row {
      font-size: min(36cqh, 8cqw);
    }

    .outline .run {
      -webkit-text-stroke-width: 0.8px;
    }
  }

  @media (prefers-reduced-motion: no-preference) {
    .rail {
      animation: danmu var(--dur) linear var(--phase) infinite;
    }

    :global(.around:not(.shown)) .rail,
    .marquee:hover .rail {
      animation-play-state: paused;
    }
  }

  @keyframes danmu {
    from {
      transform: translate3d(0, 0, 0);
    }

    to {
      transform: translate3d(-50%, 0, 0);
    }
  }
</style>

<!--
  @component
  A doorway to another aperture section: frame number and corner arrow at top,
  section name and brief note anchored at the bottom, with a quiet background
  architectural or editorial vector motif seated in the upper-right field.
-->
<script lang="ts">
  import ArrowUpRight from '@lucide/svelte/icons/arrow-up-right'

  import { LEAD } from '#lib/brand/mark.ts'

  import './presets.css'

  interface Props {
    number: string
    name: string
    note: string
    href: string
    accent?: string
    motif?: 'lead' | 'blueprint' | 'folio'
  }

  let {
    number,
    name,
    note,
    href,
    accent,
    motif = 'blueprint',
  }: Props = $props()
</script>

<a
  class="preset portal"
  {href}
  style:--portal-accent={accent ?? 'var(--accent)'}
>
  <svg
    class="motif"
    viewBox="0 0 240 160"
    preserveAspectRatio="xMaxYMin slice"
    aria-hidden="true"
  >
    {#if motif === 'lead'}
      <g class="art">
        <path class="hair" d="M90 22H240M90 86H240M116 0V124" />
        <path class="hair dash" d="M98 54H240M195 0V116" />
        <path
          class="wire"
          d={LEAD}
          transform="translate(116 22) scale(.4)"
        />
        <path class="dot" d="M200 54 210 42V66Z" />
      </g>
    {:else if motif === 'blueprint'}
      <g class="art">
        <!-- Oversized cropped drafting circles & precision crosshairs -->
        <circle class="hair" cx="182" cy="54" r="66" />
        <circle class="hair dash" cx="182" cy="54" r="44" />
        <circle class="wire" cx="182" cy="54" r="22" />
        <line class="hair dash" x1="88" y1="54" x2="240" y2="54" />
        <line class="hair dash" x1="182" y1="0" x2="182" y2="148" />
        <!-- Cropped chamfered aperture frame -->
        <path
          class="wire"
          d="M128 54 L148 34 H216 Q224 34 224 42 V66 Q224 74 216 74 H148 Z"
        />
        <circle class="dot" cx="182" cy="54" r="2.5" />
      </g>
    {:else}
      <g class="art">
        <!-- Subtle editorial ruled grid & offset margin column -->
        <line class="hair" x1="124" y1="0" x2="124" y2="160" />
        <line class="hair dash" x1="142" y1="0" x2="142" y2="160" />
        <line class="wire" x1="154" y1="30" x2="226" y2="30" />
        <line class="hair" x1="154" y1="44" x2="218" y2="44" />
        <line class="hair" x1="154" y1="58" x2="224" y2="58" />
        <line class="hair" x1="154" y1="72" x2="206" y2="72" />
        <line class="hair" x1="154" y1="86" x2="214" y2="86" />
        <line class="hair dash" x1="154" y1="100" x2="192" y2="100" />
        <rect class="dot" x="131" y="28" width="4" height="18" rx="1" />
      </g>
    {/if}
  </svg>

  <header class="head">
    <span class="num tabular">{number}</span>
    <span class="arrow" aria-hidden="true">
      <ArrowUpRight size="1em" strokeWidth={2} />
    </span>
  </header>

  <div class="body">
    <h3 class="name">{name}</h3>
    <p class="small secondary note">{note}</p>
  </div>
</a>

<style>
  .portal {
    padding: var(--pad);
    border-radius: 0.25rem;
    background: var(--panel);
    box-shadow: inset 0 0 0 1px var(--line);
    color: var(--on-ink);
    text-decoration: none;
    isolation: isolate;
    transition:
      box-shadow var(--turn),
      background-color var(--turn);
  }

  .portal::before {
    content: '';
    position: absolute;
    inset: 0 0 auto;
    height: clamp(2px, 2cqmin, 4px);
    background: var(--paper);
    transform: scaleX(0);
    transform-origin: 0 50%;
    transition: transform var(--turn);
  }

  .motif {
    position: absolute;
    inset: 0;
    z-index: -1;
    width: 100%;
    height: 100%;
    pointer-events: none;
  }

  .art {
    transition:
      transform var(--turn),
      opacity var(--turn);
    opacity: 0.86;
  }

  .motif .hair {
    fill: none;
    stroke: color-mix(in oklab, var(--paper) 12%, transparent);
    stroke-width: 1;
    vector-effect: non-scaling-stroke;
  }

  .motif .dash {
    stroke-dasharray: 2 5;
  }

  .motif .wire {
    fill: none;
    stroke: color-mix(in oklab, var(--paper) 22%, transparent);
    stroke-width: 1.1;
    vector-effect: non-scaling-stroke;
  }

  .motif .dot {
    fill: var(--portal-accent);
    opacity: 0.7;
  }

  .head {
    display: flex;
    align-items: center;
    justify-content: space-between;
  }

  .num {
    font: 800 clamp(0.85rem, 11cqmin, 1.35rem) / 1 var(--grotesk);
    font-stretch: 68%;
    color: var(--portal-accent);
  }

  .arrow {
    display: grid;
    color: var(--on-ink-2);
    transition:
      translate var(--turn),
      color var(--turn);
  }

  .body {
    margin-top: auto;
    display: flex;
    flex-direction: column;
    gap: 0.3em;
  }

  .note {
    transition: color var(--turn);
  }

  .portal:is(:hover, :focus-visible) {
    background: var(--panel-2);
    box-shadow: inset 0 0 0 1px
      color-mix(in oklab, var(--paper) 45%, transparent);
  }

  .portal:is(:hover, :focus-visible)::before {
    transform: scaleX(1);
  }

  .portal:is(:hover, :focus-visible) .art {
    opacity: 1;
    transform: translate(-3px, 2px);
  }

  .portal:is(:hover, :focus-visible) .arrow {
    color: var(--paper);
    translate: 14% -14%;
  }

  .portal:is(:hover, :focus-visible) .note {
    color: var(--on-ink);
  }

  @container (height < 8.5rem) {
    .art {
      opacity: 0.6;
    }

    .name {
      font-size: min(30cqh, 18cqw);
    }
  }

  @container piece (height < 5rem) {
    .portal {
      flex-direction: row;
      align-items: center;
      gap: 0.35rem;
    }

    .motif,
    .note {
      display: none;
    }

    .head {
      display: contents;
    }

    .body {
      margin-top: 0;
      order: 1;
    }

    .arrow {
      order: 2;
      margin-left: auto;
    }

    .name {
      font-size: min(42cqh, 15cqw);
    }
  }

  @container piece (width < 6rem) {
    .portal {
      padding: 0;
      justify-content: center;
      align-items: center;
      background: transparent;
      box-shadow: none;
    }

    .head,
    .motif,
    .note {
      display: none;
    }

    .body {
      margin-top: 0;
    }
  }
</style>

<!--
  @component
  One piece of the canvas, drawn to whatever box the layout gives it. Each
  piece is a size container: its type is set in container units, and
  secondary lines drop out when its box is short, so the layout never has
  to measure text. Quiet materials carry the page: dark panels, type on
  the ground, a paper slip; the Ekesti accent lives in small details, a
  vermilion chip or dot, a stamp, station script as texture.
-->
<script lang="ts">
  import ArrowRight from '@lucide/svelte/icons/arrow-right'
  import ArrowUpRight from '@lucide/svelte/icons/arrow-up-right'

  import Glyphs from '#lib/station/glyphs.svelte'

  import { PHOTOS } from '../backdrop/scenes.ts'
  import type { Piece } from './pieces.ts'

  interface Props {
    piece: Piece
  }

  let { piece }: Props = $props()

  /**
   * Station script for the texture panels: words that never read.
   */
  const SCRIPT = [
    'transmission open',
    'ekesti station relay',
    'signal hold carrier',
    'bench log entry',
    'field record',
    'carrier drift one',
    'end of line',
  ]
</script>

<div class={['piece', piece.kind]}>
  {#if piece.kind === 'project'}
    <header class="slug">
      <span class="chip">{piece.code}</span>
      <span class="small">{piece.label}</span>
    </header>
    <h3 class="name">{piece.name}</h3>
    <p class="text secondary">{piece.text}</p>
    <footer class="foot">
      <span class="small tabular">{piece.version}</span>
      <Glyphs text={piece.name} class="script" />
    </footer>
  {:else if piece.kind === 'field'}
    <img src={PHOTOS[piece.scene]} alt="" />
    <span class="caption small">{piece.caption}</span>
  {:else if piece.kind === 'line'}
    <p class="said">{piece.line}</p>
    <span class="small">{piece.credit}</span>
  {:else if piece.kind === 'figure'}
    {#if piece.live}<span class="dot" aria-hidden="true"></span>{/if}
    <p class="numeral">{piece.value}</p>
    <span class="small">{piece.label}</span>
  {:else if piece.kind === 'stamp'}
    <div class="ring">
      <span class="small">{piece.top}</span>
      <strong>{piece.word}</strong>
    </div>
  {:else if piece.kind === 'ticket'}
    <header class="slug">
      <span class="chip">{piece.code}</span>
      <span class="small">{piece.label}</span>
    </header>
    <h3 class="name">{piece.name}</h3>
    <dl class="specs secondary">
      {#each piece.specs as [term, value] (term)}
        <div>
          <dt class="small">{term}</dt>
          <dd>{value}</dd>
        </div>
      {/each}
    </dl>
    <footer class="cut">
      <span class="small tabular">{piece.serial}</span>
      <Glyphs text={piece.serial} class="script" />
    </footer>
  {:else if piece.kind === 'links'}
    <span class="small">{piece.label}</span>
    <ol class="rows">
      {#each piece.links as link, index (link)}
        <li>
          <span class="small tabular"
            >{String(index + 1).padStart(2, '0')}</span
          >
          <span class="grow">{link}</span>
          <ArrowUpRight size="1em" strokeWidth={1.75} aria-hidden="true" />
        </li>
      {/each}
    </ol>
  {:else if piece.kind === 'dispatch'}
    <header class="slug">
      <span class="small">{piece.label}</span>
      <span class="small tabular"
        >{String(piece.entries.length).padStart(2, '0')}</span
      >
    </header>
    <ul class="rows dated">
      {#each piece.entries as [date, title] (title)}
        <li>
          <span class="small tabular">{date}</span>
          <span>{title}</span>
        </li>
      {/each}
    </ul>
  {:else if piece.kind === 'call'}
    <h3 class="name">{piece.name}</h3>
    <p class="text secondary">{piece.text}</p>
    <span class="key" aria-hidden="true"><ArrowRight size="1em" /></span>
  {:else if piece.kind === 'readout'}
    <span class="small">{piece.label}</span>
    <dl class="pairs">
      {#each piece.pairs as [term, value] (term)}
        <div>
          <dt class="small">{term}</dt>
          <dd class="tabular">{value}</dd>
        </div>
      {/each}
    </dl>
  {:else if piece.kind === 'board'}
    <span class="small">{piece.label}</span>
    <ul class="rows">
      {#each piece.rows as [name, state] (name)}
        <li>
          <span class="grow">{name}</span>
          <span class="state small">{state}</span>
        </li>
      {/each}
    </ul>
  {:else if piece.kind === 'script'}
    <span class="chip">{piece.code}</span>
    <div class="texture" aria-hidden="true">
      {#each SCRIPT.slice(0, piece.lines) as words (words)}
        <Glyphs text={words} class="script" />
      {/each}
    </div>
  {:else if piece.kind === 'swatch'}
    <span class="small">{piece.label}</span>
    <div class="inks">
      {#each piece.inks as ink, index (ink)}
        <div class="ink">
          <span class="small">{ink}</span>
        </div>
      {/each}
    </div>
  {/if}
</div>

<style>
  .piece {
    --line: color-mix(in oklab, var(--paper) 12%, transparent);
    --panel: color-mix(in oklab, var(--paper) 5%, var(--ink));
    --pad: clamp(0.5rem, 6cqmin, 0.875rem);
    position: relative;
    container-type: size;
    box-sizing: border-box;
    width: 100%;
    height: 100%;
    display: flex;
    flex-direction: column;
    gap: clamp(0.25rem, 3cqmin, 0.5rem);
    overflow: hidden;
    color: var(--on-ink);
    font: 500 clamp(0.6875rem, 6cqmin, 0.8125rem) / 1.35 var(--grotesk);
  }

  .piece * {
    margin: 0;
  }

  /* The panel kinds: a step lighter than the ground, one faint edge. */
  .project,
  .figure,
  .dispatch,
  .readout,
  .board,
  .script,
  .swatch {
    padding: var(--pad);
    border-radius: 0.625rem;
    background: var(--panel);
    box-shadow: inset 0 0 0 1px var(--line);
  }

  .small {
    color: var(--on-ink-2);
    font-size: clamp(0.5625rem, 5cqmin, 0.6875rem);
    font-weight: 600;
    letter-spacing: 0.04em;
  }

  .tabular {
    font-variant-numeric: tabular-nums;
  }

  .slug {
    display: flex;
    align-items: center;
    justify-content: space-between;
    gap: 0.5rem;
  }

  .chip {
    align-self: flex-start;
    padding: 0.1em 0.45em;
    border-radius: 0.25rem;
    background: var(--vermilion-on-ink);
    color: var(--ink);
    font-size: clamp(0.5625rem, 5cqmin, 0.6875rem);
    font-weight: 700;
    letter-spacing: 0.06em;
  }

  .name {
    font: 900 min(18cqh, 15cqw) / 0.86 var(--grotesk);
    font-stretch: 62%;
    letter-spacing: -0.01em;
    text-transform: uppercase;
  }

  .text {
    color: var(--on-ink-2);
  }

  .grow {
    flex: 1;
    min-width: 0;
    overflow: hidden;
    text-overflow: ellipsis;
    white-space: nowrap;
  }

  .piece :global(.script) {
    height: clamp(4px, 3cqmin, 6px);
    max-width: 60%;
  }

  .dot {
    position: absolute;
    top: var(--pad);
    right: var(--pad);
    width: 0.5rem;
    height: 0.5rem;
    border-radius: 50%;
    background: var(--vermilion-on-ink);
    box-shadow: 0 0 0 3px
      color-mix(in oklab, var(--vermilion-on-ink) 22%, transparent);
  }

  /* Secondary lines go when a box is too short to hold them. */
  @container (height < 7.5rem) {
    .secondary {
      display: none;
    }
  }

  .foot,
  .cut {
    display: flex;
    align-items: center;
    justify-content: space-between;
    gap: 0.5rem;
    margin-top: auto;
    padding-top: clamp(0.25rem, 3cqmin, 0.5rem);
  }

  .foot {
    border-top: 1px solid var(--line);
    color: color-mix(in oklab, var(--paper) 35%, transparent);
  }

  /* A treated picture: hard grey under a halftone, with crop marks. */
  .field {
    border-radius: 0.375rem;
  }

  .field img {
    position: absolute;
    inset: 0;
    width: 100%;
    height: 100%;
    object-fit: cover;
    filter: grayscale(1) contrast(1.5) brightness(0.85);
    mask: radial-gradient(circle, #000 55%, #0006 62%) 0 0 / 4px 4px;
  }

  .field::before,
  .field::after {
    content: '';
    position: absolute;
    z-index: 1;
    width: 0.75rem;
    height: 0.75rem;
    border: 0 solid var(--paper);
  }

  .field::before {
    top: 0.375rem;
    left: 0.375rem;
    border-width: 1px 0 0 1px;
  }

  .field::after {
    right: 0.375rem;
    bottom: 0.375rem;
    border-width: 0 1px 1px 0;
  }

  .caption {
    position: absolute;
    left: 0.5rem;
    bottom: 0.5rem;
    padding: 0.15em 0.45em;
    background: var(--ink);
    color: var(--on-ink);
  }

  /* A line said: type on the ground, under a ticked rule. */
  .line {
    justify-content: flex-end;
    padding-top: 0.5rem;
    border-top: 1px solid var(--on-ink-2);
    background: repeating-linear-gradient(
        90deg,
        var(--on-ink-2) 0 1px,
        transparent 1px 1.25rem
      )
      0 0 / 100% 0.3rem no-repeat;
  }

  .said {
    font: 700 min(22cqh, 11cqw) / 1.02 var(--grotesk);
    letter-spacing: -0.015em;
  }

  /* A figure: one condensed numeral over its slug. */
  .figure {
    justify-content: flex-end;
  }

  .numeral {
    font: 900 min(62cqh, 58cqw) / 0.8 var(--grotesk);
    font-stretch: 62%;
    font-variant-numeric: tabular-nums;
    letter-spacing: -0.03em;
  }

  /* A stamp: a vermilion ring, set crooked. */
  .stamp {
    align-items: center;
    justify-content: center;
  }

  .ring {
    display: flex;
    flex-direction: column;
    align-items: center;
    justify-content: center;
    gap: 0.1em;
    height: 88cqmin;
    aspect-ratio: 1;
    border: max(2px, 2cqmin) solid var(--vermilion-on-ink);
    border-radius: 50%;
    outline: 1px solid var(--vermilion-on-ink);
    outline-offset: -6cqmin;
    color: var(--vermilion-on-ink);
    rotate: -14deg;
  }

  .ring .small {
    color: inherit;
  }

  .ring strong {
    font: 900 18cqmin / 1 var(--grotesk);
    font-stretch: 62%;
  }

  /* A release ticket: a paper slip with punched sides and a cut line. */
  .ticket {
    padding: var(--pad) calc(var(--pad) * 1.3);
    border-radius: 0.5rem;
    background: var(--paper);
    color: var(--ink);
    mask:
      radial-gradient(circle at 0 68%, transparent 0.45rem, #000 0.48rem)
        left / 51% 100% no-repeat,
      radial-gradient(circle at 100% 68%, transparent 0.45rem, #000 0.48rem)
        right / 51% 100% no-repeat;
  }

  .ticket .small {
    color: color-mix(in oklab, var(--ink) 58%, var(--paper));
  }

  .ticket .chip {
    background: var(--vermilion);
    color: var(--paper);
  }

  .specs {
    display: grid;
    grid-template-columns: repeat(3, 1fr);
    gap: 0.5rem;
  }

  .specs dd {
    font-weight: 700;
  }

  .cut {
    border-top: 1px dashed color-mix(in oklab, var(--ink) 40%, transparent);
  }

  /* Lists: rows between hairlines, cut off where the box ends. */
  .rows {
    display: flex;
    flex-direction: column;
    min-height: 0;
    padding: 0;
    list-style: none;
  }

  .rows li {
    display: flex;
    align-items: center;
    gap: 0.5rem;
    padding-block: clamp(0.25rem, 3cqh, 0.45rem);
    border-bottom: 1px solid var(--line);
  }

  .dated li {
    display: grid;
    grid-template-columns: 30% 1fr;
    border-bottom: 0;
    border-top: 1px solid var(--line);
  }

  .links {
    padding-top: 0.25rem;
  }

  .links li {
    font-weight: 600;
  }

  /* A call to join: a vermilion slab with a round key. */
  .call {
    padding: var(--pad);
    border-radius: 0.625rem;
    background: var(--vermilion-on-ink);
    color: var(--ink);
  }

  .call .text {
    color: color-mix(in oklab, var(--ink) 70%, transparent);
  }

  .call .name {
    font-size: min(30cqh, 16cqw);
  }

  .key {
    display: grid;
    place-items: center;
    width: 1.75rem;
    height: 1.75rem;
    margin-top: auto;
    border-radius: 50%;
    background: var(--ink);
    color: var(--vermilion-on-ink);
    font-size: 0.875rem;
  }

  /* A readout: terms and values on a ticked axis, as an instrument's. */
  .pairs {
    display: grid;
    grid-template-columns: repeat(auto-fill, minmax(5.5rem, 1fr));
    gap: 0.5rem 0.75rem;
    margin-top: auto;
  }

  .pairs div {
    padding-top: 0.3rem;
    border-top: 1px solid var(--on-ink-2);
  }

  .pairs dd {
    font-weight: 700;
  }

  /* A board of states: each a chip, quiet. */
  .state {
    padding: 0.1em 0.45em;
    border-radius: 0.25rem;
    background: color-mix(in oklab, var(--paper) 8%, transparent);
  }

  /* Station script as texture, filling its panel. */
  .texture {
    display: flex;
    flex-direction: column;
    justify-content: flex-end;
    gap: clamp(4px, 4cqh, 10px);
    flex: 1;
    min-height: 0;
    color: color-mix(in oklab, var(--paper) 30%, transparent);
  }

  .texture :global(.script) {
    max-width: none;
  }

  /* Spot inks, as on a print's colour bar: paper, vermilion, ink. */
  .inks {
    display: flex;
    flex-direction: column;
    flex: 1;
    gap: 0.375rem;
    min-height: 0;
  }

  .ink {
    display: flex;
    align-items: flex-end;
    flex: 1;
    padding: 0.375rem;
    border-radius: 0.375rem;
    background: var(--paper);
  }

  .ink .small {
    color: var(--ink);
  }

  .ink:nth-child(2) {
    background: var(--vermilion-on-ink);
  }

  .ink:nth-child(3) {
    background: var(--ink);
    box-shadow: inset 0 0 0 1px var(--line);
  }

  .ink:nth-child(3) .small {
    color: var(--on-ink-2);
  }
</style>

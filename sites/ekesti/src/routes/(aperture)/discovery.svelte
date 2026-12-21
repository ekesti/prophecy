<script lang="ts">
  import { strings } from '@ekesti/prophecy/runtime'

  import { FULL, PLATE } from '#lib/brand/mark'

  const t = strings('discovery', {
    explore: 'Explore the lab',
  })

  interface _DiscoveryCopy {
    readonly brand: string
    readonly suffix: string
    readonly identity: readonly [string, string]
    readonly philosophy: string
  }

  interface _Props {
    copy: _DiscoveryCopy
    active: boolean
    /**
     * Plate is stepped back into the canvas overview: redact the small copy
     * into crisp spoiler blocks instead of shrinking illegible text.
     */
    canvas?: boolean
    zoom: () => void
  }

  let { copy, active, canvas = false, zoom }: _Props = $props()
</script>

<div class={['discovery', { canvas }]} data-roll="k-discovery">
  <p class="identity">
    <span class="visually-hidden">{copy.brand}</span>
    <span class="line" style:--delay="0ms">
      <span class="copy">{copy.identity[0]}</span>
    </span>
    <span class="line" style:--delay="55ms">
      <span class="copy">{copy.identity[1]}</span>
    </span>
  </p>
  <p class="philosophy">
    <span class="line" style:--delay="110ms">
      <span class="copy">{copy.philosophy}</span>
    </span>
  </p>

  <button type="button" disabled={!active} onclick={zoom}>
    <span class="figure" aria-hidden="true">
      <span class="plate">
        <svg viewBox="0 0 {PLATE.width} {PLATE.height}">
          <path d={FULL} fill="currentColor" fill-rule="evenodd" />
        </svg>
      </span>
      {copy.suffix}
    </span>
    <span class="trigger">
      <svg class="arrow" viewBox="0 0 24 24" aria-hidden="true">
        <path
          d="M21 3 4 20M4 5v15h15"
          fill="none"
          stroke="currentColor"
          stroke-width="3"
        />
      </svg>
      <span class="action">{t.explore()}</span>
    </span>
  </button>
</div>

<style>
  .discovery {
    position: absolute;
    left: calc(8.5 * var(--u));
    bottom: 0;
    width: calc(101 * var(--u));
    color: var(--ink);
  }

  .identity {
    max-width: calc(82 * var(--u));
    font: 450 clamp(4.25 * var(--u), 1.0625rem, 6.75 * var(--u)) / 1.25
      var(--grotesk);
    letter-spacing: -0.01em;
  }

  .philosophy {
    margin-top: calc(1.8 * var(--u));
    color: var(--ink-3);
    font: 430 clamp(3.3 * var(--u), 0.875rem, 5.2 * var(--u)) / 1.35
      var(--grotesk);
    letter-spacing: -0.005em;
  }

  .line {
    position: relative;
    display: block;
    width: fit-content;
  }

  .copy {
    display: block;
  }

  .line::after {
    content: '';
    position: absolute;
    inset: 0.18em 0 0.14em;
    background: currentColor;
    transform-origin: 100% 50%;
    transform: scaleX(0);
    pointer-events: none;
  }

  .philosophy .line::after {
    inset: 0.22em 0 0.16em;
  }

  .canvas .copy {
    opacity: 0;
  }

  .canvas .line::after {
    transform-origin: 0% 50%;
    transform: scaleX(1);
  }

  button,
  .trigger {
    display: flex;
    align-items: flex-end;
    gap: calc(2 * var(--u));
  }

  button {
    width: 100%;
    height: calc(8.5 * var(--u));
    pointer-events: none;
  }

  button:enabled :is(.plate, .trigger) {
    pointer-events: auto;
  }

  button:disabled {
    opacity: 1;
  }

  button:focus-visible {
    outline-offset: calc(0.5 * var(--u));
  }

  .figure {
    position: absolute;
    left: 0;
    bottom: 100%;
    display: flex;
    align-items: center;
    gap: 0.4em;
    padding-bottom: calc(3 * var(--u));
    font: 780 clamp(6.6 * var(--u), 1.625rem, 8.5 * var(--u)) / 1
      var(--grotesk);
    letter-spacing: -0.04em;
  }

  .plate {
    position: relative;
    width: clamp(23 * var(--u), 6rem, 28 * var(--u));
  }

  .plate svg {
    display: block;
    width: 100%;
  }

  .plate::after {
    content: '';
    position: absolute;
    inset: -18% calc(100% * (600 - 362) / 600) -18% calc(100% * 124 / 600);
    border: max(1px, 0.3 * var(--u)) solid var(--vermilion);
    background: color-mix(in oklab, var(--vermilion) 15%, transparent);
  }

  button::after {
    content: '';
    flex: 1;
    height: max(1px, 0.16 * var(--u));
    background: currentColor;
  }

  .arrow {
    width: clamp(4.6 * var(--u), 1.125rem, 6.5 * var(--u));
    color: var(--vermilion);
  }

  .action {
    font: 750 clamp(3.8 * var(--u), 0.9375rem, 6 * var(--u)) / 0.686
      var(--grotesk);
    font-stretch: 88%;
    text-transform: uppercase;
    letter-spacing: 0.035em;
    text-box: trim-both cap alphabetic;
  }

  button:is(:hover, :focus-visible, :disabled) .plate::after {
    inset-inline: -5%;
  }

  button:enabled:is(:hover, :focus-visible) .action {
    letter-spacing: 0.075em;
  }

  button:enabled:is(:hover, :focus-visible) .arrow {
    translate: -12% 10%;
  }

  /* In portrait 90° gate, seat Labs + identity beside the slogan with clean breathing room, and Explore across y 55–65u above the chevron apex. */
  @media (width < 900px), (height < 580px) {
    .philosophy {
      display: none;
    }

    .identity {
      font-size: calc(5.4 * var(--u));
    }

    .discovery button {
      height: calc(12 * var(--u));
    }
  }

  @media (width < 680px) and (max-aspect-ratio: 20/23) {
    :global(.site[data-back]) .identity {
      display: none;
    }

    :global(.site[data-back]) .figure {
      padding-bottom: calc(10 * var(--u));
      font-size: calc(12 * var(--u));
    }

    :global(.site[data-back]) .plate {
      width: calc(34 * var(--u));
    }

    :global(.site[data-back]) .action {
      font-size: calc(8 * var(--u));
    }

    :global(.site:not([data-back])) .discovery {
      inset: var(--panel-top) 0 auto;
      width: auto;
      height: var(--panel-height);
      display: flex;
      flex-direction: column;
      justify-content: flex-end;
    }

    :global(.site:not([data-back])) .figure {
      top: calc(0.7 * var(--u));
      left: var(--second-column);
      bottom: auto;
      padding-bottom: 0;
      font-size: calc(8.5 * var(--u));
    }

    :global(.site:not([data-back])) .plate {
      width: calc(29 * var(--u));
    }

    :global(.site:not([data-back])) .identity {
      position: absolute;
      top: calc(13 * var(--u));
      left: var(--second-column);
      right: 0;
      max-width: none;
      font-size: calc(6.5 * var(--u));
      line-height: 1.24;
      text-wrap: balance;
    }

    :global(.site:not([data-back])) :is(.line, .copy) {
      display: inline;
      opacity: 1;
    }

    :global(.site:not([data-back])) .line::after {
      display: none;
    }

    :global(.site:not([data-back])) .trigger {
      position: relative;
    }

    :global(.site:not([data-back])) .trigger::before,
    :global(.site:not([data-back])) .plate::before {
      content: '';
      position: absolute;
      inset: 50% 0 auto;
      height: 44px;
      translate: 0 -50%;
    }

    :global(.site:not([data-back])) .arrow {
      margin-left: calc(-0.75 * var(--u));
      width: calc(7.2 * var(--u));
    }

    :global(.site:not([data-back])) .action {
      font-size: calc(6.5 * var(--u));
    }
  }

  @media (prefers-reduced-motion: no-preference) and (hover: hover) {
    .copy {
      transition: opacity 150ms ease 80ms;
    }

    .canvas .copy {
      transition: opacity 160ms ease calc(var(--delay, 0ms) + 120ms);
    }

    .line::after {
      transition: transform 380ms var(--respond) var(--delay, 0ms);
    }

    .canvas .line::after {
      transition: transform 420ms var(--respond) var(--delay, 0ms);
    }

    .plate::after {
      transition: inset 440ms var(--respond);
    }

    .arrow {
      transition: translate 320ms var(--respond);
    }

    .action {
      transition:
        letter-spacing 360ms var(--respond),
        color 200ms;
    }
  }
</style>

<script lang="ts">
  import { FULL, PLATE } from '#lib/brand/mark.ts'

  interface Props {
    active: boolean
    zoom: () => void
  }

  let { active, zoom }: Props = $props()
</script>

<div class="discovery" data-roll="k-discovery">
  <p class="identity">
    <span class="visually-hidden">Ekesti Labs.</span>
    Open-source tools for writing and publishing.
  </p>

  <button type="button" disabled={!active} onclick={zoom}>
    <span class="figure" aria-hidden="true">
      <span class="plate">
        <svg viewBox="0 0 {PLATE.width} {PLATE.height}">
          <path d={FULL} fill="currentColor" fill-rule="evenodd" />
        </svg>
      </span>
      Labs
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
      <span class="action">Explore the lab</span>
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
    font: 450 clamp(4.25 * var(--u), 1.0625rem, 6.75 * var(--u)) / 1.25
      var(--grotesk);
    letter-spacing: -0.01em;
    text-wrap: balance;
  }

  button,
  .trigger {
    display: flex;
    align-items: flex-end;
    gap: calc(2 * var(--u));
  }

  button {
    width: 100%;
    height: calc(14 * var(--u));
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
    color: var(--vermilion);
    letter-spacing: 0.075em;
  }

  button:enabled:is(:hover, :focus-visible) .arrow {
    translate: -12% 10%;
  }

  @media (prefers-reduced-motion: no-preference) {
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

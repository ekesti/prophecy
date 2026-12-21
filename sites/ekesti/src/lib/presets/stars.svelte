<!--
  @component
  GitHub organization star counter card for the stepped-back canvas: a dark
  specimen tile with a clear, monumental tabular count, Star mark, and
  GitHub handle. On hover a warm paper surface sweeps up from the bottom,
  inverting the card to ink-on-paper while filling the star in vermilion.
-->
<script lang="ts">
  import { strings } from '@ekesti/prophecy/runtime'
  import ArrowUpRight from '@lucide/svelte/icons/arrow-up-right'
  import Star from '@lucide/svelte/icons/star'

  import './presets.css'

  const t = strings('stars', {
    label: 'GitHub Stars',
    total: 'Total',
    org: '{org} on GitHub',
    count: '{count} {label} on {org}',
  })

  interface _Props {
    /**
     * Total stars across the organization, or `null` when unavailable.
     */
    count: number | null
    org: string
    label?: string
    href?: string
  }

  let {
    count,
    org,
    label = t.label(),
    href = `https://github.com/${org}`,
  }: _Props = $props()

  const formatted = $derived(
    count === null ? '—' : new Intl.NumberFormat('en-US').format(count),
  )
</script>

<a
  class="preset stars"
  {href}
  target="_blank"
  rel="noreferrer"
  aria-label={count === null
    ? t.org({ org })
    : t.count({ count: formatted, label, org })}
>
  <header class="head">
    <span class="star" aria-hidden="true">
      <Star size="100%" strokeWidth={2} />
    </span>
    <span class="small heading">{label}</span>
  </header>

  <div class="stat">
    <span class="prefix small">{t.total()}</span>
    <span class="figure tabular">{formatted}</span>
  </div>

  <footer class="foot">
    <span class="org small">
      <svg
        class="gh"
        width="12"
        height="12"
        viewBox="0 0 16 16"
        aria-hidden="true"
      >
        <path
          fill="currentColor"
          d="M8 0C3.58 0 0 3.58 0 8c0 3.54 2.29 6.53 5.47 7.59.4.07.55-.17.55-.38 0-.19-.01-.82-.01-1.49-2.01.37-2.53-.49-2.69-.94-.09-.23-.48-.94-.82-1.13-.28-.15-.68-.52-.01-.53.63-.01 1.08.58 1.23.82.72 1.21 1.87.87 2.33.66.07-.52.28-.87.51-1.07-1.78-.2-3.64-.89-3.64-3.95 0-.87.31-1.59.82-2.15-.08-.2-.36-1.02.08-2.12 0 0 .67-.21 2.2.82a7.65 7.65 0 0 1 2-.27c.68 0 1.36.09 2 .27 1.53-1.04 2.2-.82 2.2-.82.44 1.1.16 1.92.08 2.12.51.56.82 1.27.82 2.15 0 3.07-1.87 3.75-3.65 3.95.29.25.54.73.54 1.48 0 1.07-.01 1.93-.01 2.2 0 .21.15.46.55.38A8.013 8.013 0 0 0 16 8c0-4.42-3.58-8-8-8Z"
        />
      </svg>
      <span>@{org}</span>
    </span>
    <span class="arrow" aria-hidden="true">
      <ArrowUpRight size="1em" strokeWidth={2} />
    </span>
  </footer>
</a>

<style>
  .stars {
    padding: var(--pad);
    border-radius: 0.25rem;
    background: var(--panel);
    box-shadow: inset 0 0 0 1px var(--line);
    color: var(--on-ink);
    text-decoration: none;
    isolation: isolate;
    transition:
      color var(--turn),
      box-shadow var(--turn);
  }

  .stars::before {
    content: '';
    position: absolute;
    inset: 0;
    z-index: -1;
    background: var(--paper);
    clip-path: inset(100% 0 0 0);
    transition: clip-path var(--turn);
  }

  .head {
    display: flex;
    align-items: center;
    gap: 0.45em;
  }

  .star {
    display: grid;
    place-items: center;
    width: clamp(0.85rem, 10cqmin, 1.15rem);
    height: clamp(0.85rem, 10cqmin, 1.15rem);
    flex: none;
    color: var(--accent);
    transition: color var(--turn);
  }

  .star :global(svg) {
    fill: transparent;
    transition: fill var(--turn);
  }

  .heading {
    text-transform: uppercase;
    letter-spacing: 0.06em;
    transition: color var(--turn);
  }

  .stat {
    margin-block: auto;
    display: flex;
    align-items: baseline;
    gap: 0.45em;
  }

  .prefix {
    text-transform: uppercase;
    letter-spacing: 0.08em;
    transition: color var(--turn);
  }

  .figure {
    font: 900 min(54cqh, 48cqw) / 0.82 var(--grotesk);
    font-stretch: 62%;
    letter-spacing: -0.02em;
  }

  .foot {
    display: flex;
    align-items: center;
    justify-content: space-between;
    gap: 0.5rem;
    padding-top: 0.5em;
    border-top: 1px solid var(--line);
    transition: border-color var(--turn);
  }

  .org {
    display: inline-flex;
    align-items: center;
    gap: 0.4em;
    transition: color var(--turn);
  }

  .gh {
    flex: none;
  }

  .arrow {
    display: grid;
    color: var(--on-ink-2);
    transition:
      translate var(--turn),
      color var(--turn);
  }

  .stars:is(:hover, :focus-visible) {
    color: var(--ink);
    box-shadow: inset 0 0 0 1px var(--paper);
  }

  .stars:is(:hover, :focus-visible)::before {
    clip-path: inset(0 0 0 0);
  }

  .stars:is(:hover, :focus-visible) .star {
    color: var(--ink);
  }

  .stars:is(:hover, :focus-visible) .star :global(svg) {
    fill: var(--ink);
  }

  .stars:is(:hover, :focus-visible) .heading,
  .stars:is(:hover, :focus-visible) .prefix,
  .stars:is(:hover, :focus-visible) .org {
    color: var(--ink-3);
  }

  .stars:is(:hover, :focus-visible) .foot {
    border-color: color-mix(in oklab, var(--ink) 16%, transparent);
  }

  .stars:is(:hover, :focus-visible) .arrow {
    color: var(--ink);
    translate: 14% -14%;
  }

  @container (width < 11rem) {
    .heading {
      font-size: 0.5625rem;
    }

    .stat {
      flex-direction: column;
      align-items: flex-start;
      gap: 0.15em;
    }

    .figure {
      font-size: min(46cqh, 42cqw);
    }

    .gh {
      display: none;
    }
  }

  @container piece (height < 6.5rem) and (width >= 11rem) {
    .stars {
      flex-direction: row;
      align-items: center;
      gap: 0.75rem;
    }

    .head {
      flex: none;
    }

    .heading,
    .prefix {
      display: none;
    }

    .stat {
      margin-block: 0;
    }

    .figure {
      font-size: min(62cqh, 24cqw);
    }

    .foot {
      margin-left: auto;
      padding-top: 0;
      border-top: 0;
    }
  }

  @container piece (width < 11rem) {
    .prefix {
      display: none;
    }

    .heading {
      font-size: clamp(0.53rem, 8.9cqw, 0.62rem);
      letter-spacing: 0.03em;
    }

    .stat {
      align-items: flex-start;
    }

    .figure {
      font-size: min(43cqh, 58cqw);
    }
  }

  @container piece (height < 7rem) and (width < 11rem) {
    .foot {
      display: none;
    }
  }

  @container piece (height < 5rem) {
    .stars {
      padding-block: 5px;
    }

    .head,
    .stat {
      flex-direction: row;
      align-items: center;
    }

    .heading {
      font-size: 0.5625rem;
    }
  }

  @container piece (width < 6rem) {
    .stars {
      padding: 0;
      justify-content: center;
      align-items: center;
      background: transparent;
      box-shadow: none;
    }

    .head,
    .prefix,
    .foot {
      display: none;
    }

    .figure {
      font-size: min(40cqh, 54cqw);
    }
  }
</style>

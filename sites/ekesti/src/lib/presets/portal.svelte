<!--
  @component
  A doorway to another aperture section: frame number, section name, brief
  note and a corner arrow, tinted with the destination's own accent. On hover
  an accent bar sweeps across the top edge and the arrow steps out.
-->
<script lang="ts">
  import ArrowUpRight from '@lucide/svelte/icons/arrow-up-right'

  import './presets.css'

  interface Props {
    number: string
    name: string
    note: string
    href: string
    accent?: string
  }

  let { number, name, note, href, accent }: Props = $props()
</script>

<a
  class="preset portal"
  {href}
  style:--portal-accent={accent ?? 'var(--accent)'}
>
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
    background: var(--portal-accent);
    transform: scaleX(0);
    transform-origin: 0 50%;
    transition: transform var(--turn);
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
      color-mix(in oklab, var(--portal-accent) 45%, transparent);
  }

  .portal:is(:hover, :focus-visible)::before {
    transform: scaleX(1);
  }

  .portal:is(:hover, :focus-visible) .arrow {
    color: var(--portal-accent);
    translate: 14% -14%;
  }

  .portal:is(:hover, :focus-visible) .note {
    color: var(--on-ink);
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
    .note {
      display: none;
    }

    .body {
      margin-top: 0;
    }
  }
</style>

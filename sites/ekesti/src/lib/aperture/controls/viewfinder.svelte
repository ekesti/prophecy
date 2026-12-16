<script lang="ts">
  import { strings } from '@ekesti/prophecy/runtime'

  import type { View } from '../motion/camera.ts'

  const t = strings('viewfinder', {
    toolbar: 'View',
    gate: 'gate',
    canvas: 'canvas',
    film: 'film',
  })

  interface Props {
    view: View
    onselect: (view: View) => void
  }

  let { view, onselect }: Props = $props()

  const views: readonly View[] = ['gate', 'canvas', 'film']
  const labels: Record<View, () => string> = {
    gate: t.gate,
    canvas: t.canvas,
    film: t.film,
  }
  const position = $derived(views.indexOf(view))
  const keys: Partial<Record<string, (index: number) => number>> = {
    ArrowLeft: (index) => (index + views.length - 1) % views.length,
    ArrowRight: (index) => (index + 1) % views.length,
    Home: () => 0,
    End: () => views.length - 1,
  }

  let buttons: HTMLButtonElement[] = $state([])

  export function focus(next: View): void {
    buttons[views.indexOf(next)]?.focus({ preventScroll: true })
  }

  function navigate(event: KeyboardEvent, index: number): void {
    const move = keys[event.key]
    if (!move || event.altKey || event.metaKey || event.ctrlKey) {
      return
    }
    event.preventDefault()
    onselect(views[move(index)])
  }
</script>

<div
  class="finder"
  role="toolbar"
  aria-label={t.toolbar()}
  style:--position={position}
>
  {#each views as mode, index (mode)}
    <button
      bind:this={buttons[index]}
      type="button"
      aria-pressed={mode === view}
      aria-controls={mode === 'film' ? 'aperture-film' : undefined}
      tabindex={mode === view ? 0 : -1}
      onclick={() => onselect(mode)}
      onkeydown={(event) => navigate(event, index)}
    >
      <svg viewBox="0 0 24 20" width="24" height="20" aria-hidden="true">
        {#if mode === 'gate'}
          <path
            fill-rule="evenodd"
            d="M2 3H22V17H2V15H6V12H2V8H6V5H2ZM13 5 9 10 13 15H20V5Z"
          />
        {:else}
          <path
            fill-rule="evenodd"
            d="M2 8 3.5 6H22V14H2ZM4 8V12H7V8ZM11 8 9.5 10 11 12H15V8ZM17 8V12H20V8Z"
          />
          {#if mode === 'canvas'}
            <path
              d="M2 2H9V4H2ZM11 2H22V4H11ZM2 16H14V18H2ZM16 16H22V18H16Z"
            />
          {:else}
            <path d="M7 0H17V5H7ZM7 15H17V20H7Z" />
            <path class="perforations" d="M8 1H16M8 4H16M8 16H16M8 19H16" />
          {/if}
        {/if}
      </svg>
      <span class="caption">
        <span aria-hidden="true">0{index + 1}</span>
        {labels[mode]()}
      </span>
    </button>
  {/each}
</div>

<style>
  .finder {
    --step: 36px;
    position: relative;
    display: flex;
    padding: 2px;
    border-radius: 6px;
    background: color-mix(in oklab, var(--paper) 12%, var(--ink));
    box-shadow: inset 0 0 0 1px
      color-mix(in oklab, var(--paper) 22%, transparent);
    color: var(--on-ink-2);
  }

  .finder::before {
    content: '';
    position: absolute;
    inset: 3px auto 3px 3px;
    width: calc(var(--step) - 2px);
    border-radius: 4px;
    background: var(--paper);
    translate: calc(var(--position) * var(--step)) 0;
    pointer-events: none;
  }

  button {
    display: grid;
    place-items: center;
    width: var(--step);
    height: 28px;
    border-radius: 4px;
  }

  @media (width < 680px), (height < 580px) {
    .finder {
      --step: 44px;
    }

    button {
      position: relative;
      height: min(36px, var(--band) - 12px);
    }

    button::after {
      content: '';
      position: absolute;
      inset: 50% 0 auto;
      height: 44px;
      translate: 0 -50%;
    }
  }

  button:hover {
    color: var(--paper);
  }

  button[aria-pressed='true'] {
    color: var(--ink);
  }

  button:focus-visible {
    outline-color: var(--vermilion-on-ink);
    outline-offset: 1px;
  }

  svg {
    position: relative;
    fill: currentColor;
  }

  .perforations {
    stroke: var(--ink);
    stroke-dasharray: 1 6;
  }

  button[aria-pressed='true'] .perforations {
    stroke: var(--paper);
  }

  .caption {
    position: absolute;
    top: calc(100% + 6px);
    right: 0;
    display: flex;
    align-items: center;
    gap: 0.6em;
    padding: 5px 8px;
    background: var(--ink);
    color: var(--paper);
    font: 650 11px / 1 var(--grotesk);
    letter-spacing: 0.07em;
    text-transform: uppercase;
    opacity: 0;
    pointer-events: none;
  }

  .caption span {
    color: var(--vermilion-on-ink);
    font-variant-numeric: tabular-nums;
  }

  .finder:not(:hover) button:focus-visible .caption {
    opacity: 1;
  }

  @media (hover: hover) {
    button[aria-pressed='false']:hover .caption {
      opacity: 1;
    }
  }

  @media (prefers-reduced-motion: no-preference) {
    .finder::before {
      transition: translate 320ms var(--settle);
    }

    button {
      transition: color 180ms var(--respond);
    }

    .caption {
      translate: 0 -3px;
    }

    button:is(:hover, :focus-visible) .caption {
      translate: 0;
      transition:
        opacity 140ms 120ms,
        translate 200ms var(--settle) 120ms;
    }
  }
</style>

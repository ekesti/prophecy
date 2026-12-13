<script lang="ts">
  import { prefersReducedMotion } from 'svelte/motion'

  import type { Scene } from '#lib/aperture/frames/frames.ts'
  import { desktop_effects } from '#lib/aperture/motion/effects.ts'

  import city from './arc-city.webp'
  import lookout from './arc-lookout.webp'
  import skyline from './arc-range.webp'
  import dusk from './arc-sky.webp'
  import span from './arc-span.webp'
  import bridge from './bridge.webp'
  import horizon from './horizon.webp'
  import mist from './mist.webp'
  import outpost from './outpost.webp'
  import { parallax } from './parallax.ts'
  import pines from './pines.webp'
  import ridge from './ridge.webp'
  import valley from './valley.webp'
  import grove from './vault-grove.webp'
  import peaks from './vault-range.webp'
  import jade from './vault-sky.webp'
  import spires from './vault-spires.webp'
  import station from './vault-station.webp'

  interface Props {
    scene: Scene
    index: number
    still: boolean
  }

  let { scene, index, still }: Props = $props()

  const editions = {
    forest: {
      sky: jade,
      range: peaks,
      middle: spires,
      structure: station,
      foreground: grove,
      beacon: [643, 173],
    },
    dusk: {
      sky: dusk,
      range: skyline,
      middle: city,
      structure: span,
      foreground: lookout,
      beacon: [624, 87],
    },
  }

  const sites = [
    { left: 539, top: 101, end: 86, rise: -28 },
    { left: 444, top: 403, end: 162, rise: 74 },
    { left: 351, top: 396, end: -136, rise: -72 },
  ]
  const site = $derived(sites[index])
  const bend = $derived(Math.sign(site.end) * Math.abs(site.rise))

  const static_view = $derived(
    still || !desktop_effects.current || prefersReducedMotion.current,
  )
</script>

<svg
  class="landscape"
  class:still={static_view}
  viewBox="0 0 820 680"
  preserveAspectRatio="xMidYMid slice"
  aria-hidden="true"
  {@attach static_view ? undefined : parallax}
>
  {#if scene === 'none'}
    {@render lab()}
  {:else}
    {@const edition = editions[scene]}
    <image
      class="plane"
      style:--depth="7px"
      href={edition.sky}
      x="-12"
      width="844"
      height="490"
    />
    <image
      class="plane"
      style:--depth="2px"
      href={edition.range}
      x="-6"
      y="164"
      width="832"
      height="386"
    />
    <image
      class="plane"
      style:--depth="-4px"
      href={edition.middle}
      x="-12"
      y="84"
      width="844"
      height="466"
    />
    {@render fog()}
    <g class="plane station">
      <image
        href={edition.structure}
        x="-18"
        y="76"
        width="856"
        height="474"
      />
      <circle
        class="beacon"
        fill="var(--signal)"
        cx={edition.beacon[0]}
        cy={edition.beacon[1]}
        r="3"
      />
    </g>
    <image
      class="plane"
      style:--depth="-31px"
      href={edition.foreground}
      x="-36"
      y="136"
      width="892"
      height="424"
    />
  {/if}
</svg>

{#snippet fog()}
  <image
    class="plane mist"
    style:--depth="-10px"
    href={mist}
    y="245"
    width="820"
    height="155"
  />
{/snippet}

{#snippet lab()}
  <g class="plane" style:--depth="9px">
    <image href={horizon} x="-12" width="844" height="420" />
    <g class="survey" stroke="currentColor" fill="none">
      <circle cx="406" cy="244" r="128" stroke-dasharray="1 5" />
      <path d="M406 97v23m-5-10h10M262 244h20m-10-5v10" />
    </g>
  </g>
  <image href={ridge} y="180" width="820" height="245" />
  <image
    class="plane"
    style:--depth="-6px"
    href={valley}
    x="-10"
    y="220"
    width="840"
    height="340"
  />
  <g class="survey" stroke="currentColor" fill="none">
    <path d="M760 120v66m-6-66h12m-6 60h6m-6-30h6" />
  </g>
  <g class="plane flock" style:--depth="-3px" fill="var(--ink)">
    {#each [[352, 218], [337, 232], [366, 227], [321, 238]] as [left, top], bird (bird)}
      <path
        class="bird"
        d="M-9 -4Q-4 -4 0 0Q4 -4 9 -3Q3 -2 0 3Q-4 -2 -9 -4Z"
        transform="translate({left} {top}) scale({1 - bird * 0.12})"
        style:animation-delay="{-bird * 0.37}s"
      />
    {/each}
  </g>
  {@render fog()}
  <g class="plane station" fill="var(--signal)">
    <image href={outpost} x="32" y="96" width="668" height="356" />
    <circle class="beacon" cx="539" cy="101" r="3" />
    <path class="lift" d="M518 289h4v9h-4Z" />
    <path class="window" d="M577 321h3v10h-3Zm-72 46h4v4h-4Z" />
  </g>
  <image
    class="plane crossing"
    href={bridge}
    x="-22"
    y="180"
    width="864"
    height="380"
  />
  <image
    class="plane"
    style:--depth="-34px"
    href={pines}
    x="-38"
    y="150"
    width="896"
    height="400"
  />
  <g class={['plane', index === 2 ? 'crossing' : 'station']} data-settle>
    {#key index}
      {@render marker()}
    {/key}
  </g>
{/snippet}

{#snippet marker()}
  <g transform="translate({site.left} {site.top})">
    <g class="pointer" fill="none" stroke="var(--paper)">
      <circle class="ping" r="10" />
      <circle class="ring" r="10" />
      <path
        d="M0 0 {bend} {site.rise}H{site.end}"
        pathLength="1"
        class="wire"
      />
    </g>
    <g transform="translate({site.end} {site.rise})">
      <g class="tag">
        <rect x="-17" y="-11" width="34" height="22" fill="var(--signal)" />
        <text y="5" text-anchor="middle">0{index + 1}</text>
      </g>
    </g>
  </g>
{/snippet}

<style>
  .landscape {
    position: absolute;
    inset: 0;
    width: 100%;
    height: 100%;
    pointer-events: none;
  }

  @media (width < 680px) and (max-aspect-ratio: 20/23) {
    :global(.reel) .landscape {
      --bleed: calc(0.5 * sin(2 * var(--plate-rot)));
      inset: 50% auto auto 50%;
      width: calc(164 * var(--u));
      height: calc(136 * var(--u));
      translate: -50% calc(-50% + 13 * var(--u) * var(--portrait-gate));
      scale: calc(1 + var(--portrait-gate) / 68 + var(--bleed));
    }
  }

  .survey {
    opacity: 0.55;
  }

  .mist {
    opacity: 0.18;
  }

  .station {
    --depth: -14px;
  }

  .crossing {
    --depth: -19px;
    --vertical: -14px;
  }

  .pointer {
    stroke-width: 1.25;
  }

  .landscape:not(.still) .pointer {
    filter: drop-shadow(0 1px 1px var(--ink));
  }

  .ping {
    opacity: 0;
  }

  text {
    fill: var(--ink);
    font: 800 15px var(--grotesk);
    font-variant-numeric: tabular-nums;
  }

  @media (prefers-reduced-motion: no-preference) {
    .landscape:not(.still) .plane {
      --amount: var(--gate-progress, 1);
      transform: translate(
        calc(var(--pan, 0) * var(--depth) * var(--amount)),
        calc(var(--tilt, 0) * var(--vertical, var(--depth)) * var(--amount))
      );
    }

    :global(.reel:not([inert])) .landscape:not(.still) .plane {
      will-change: transform;
    }

    .landscape:not(.still) .mist {
      animation: drift 24s ease-in-out infinite alternate;
    }

    .landscape:not(.still) .flock {
      animation: cross 32s linear infinite -10s;
    }

    .landscape:not(.still) .bird {
      transform-box: fill-box;
      transform-origin: center;
      animation: glide 2.8s ease-in-out infinite;
    }

    .landscape:not(.still) .beacon {
      animation: transmit 4.8s ease-out infinite;
    }

    .landscape:not(.still) .lift {
      animation: travel 13s var(--settle) infinite;
    }

    .landscape:not(.still) .window {
      animation: light 11s steps(1) infinite;
    }

    .landscape:not(.still) .ring {
      transform-box: fill-box;
      transform-origin: center;
      animation: lock 380ms var(--respond) both;
    }

    .landscape:not(.still) .ping {
      transform-box: fill-box;
      transform-origin: center;
      stroke: var(--signal);
      animation: ping 680ms ease-out both;
    }

    .landscape:not(.still) .wire {
      stroke-dasharray: 1;
      animation: trace 480ms var(--settle) 70ms both;
    }

    .landscape:not(.still) .tag {
      transform-box: fill-box;
      transform-origin: center;
      animation: badge 340ms var(--respond) 220ms both;
    }

    :global(.reel[inert]) .landscape:not(.still) * {
      animation-play-state: paused;
    }
  }

  @keyframes drift {
    from {
      translate: -13% 1%;
      opacity: 0.09;
    }
    to {
      translate: 14% -1.5%;
      opacity: 0.32;
    }
  }

  @keyframes cross {
    0% {
      translate: -20% 9%;
      opacity: 0;
    }
    12%,
    41% {
      opacity: 1;
    }
    53%,
    100% {
      translate: 13% -7%;
      opacity: 0;
    }
  }

  @keyframes glide {
    0%,
    32%,
    64%,
    100% {
      scale: 1 1;
    }
    16%,
    48% {
      scale: 1 -0.6;
    }
  }

  @keyframes transmit {
    0%,
    22%,
    100% {
      opacity: 0.3;
    }
    5%,
    12% {
      opacity: 1;
    }
  }

  @keyframes travel {
    0%,
    20%,
    90%,
    100% {
      translate: 0;
    }
    40%,
    70% {
      translate: 0 -45px;
    }
  }

  @keyframes light {
    0%,
    45%,
    49%,
    100% {
      opacity: 1;
    }
    44%,
    48%,
    78% {
      opacity: 0;
    }
  }

  @keyframes lock {
    from {
      opacity: 0;
      scale: 1.7;
    }
  }

  @keyframes ping {
    from {
      opacity: 0.75;
      scale: 0.9;
    }
    to {
      opacity: 0;
      scale: 2.3;
    }
  }

  @keyframes badge {
    from {
      opacity: 0;
      scale: 0.82;
    }
  }

  @keyframes trace {
    from {
      stroke-dashoffset: 1;
    }
  }
</style>

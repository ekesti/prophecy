<script lang="ts">
  import type { Attachment } from 'svelte/attachments'
  import { on } from 'svelte/events'
  import { prefersReducedMotion } from 'svelte/motion'

  import bridge from './bridge.webp'
  import horizon from './horizon.webp'
  import mist from './mist.webp'
  import outpost from './outpost.webp'
  import pines from './pines.webp'
  import ridge from './ridge.webp'
  import valley from './valley.webp'

  interface Props {
    index: number
    still: boolean
  }

  let { index, still }: Props = $props()

  const sites = [
    { left: 539, top: 101, end: 86, rise: -28 },
    { left: 444, top: 403, end: 162, rise: 74 },
    { left: 351, top: 396, end: -136, rise: -72 },
  ]
  const site = $derived(sites[index])
  const bend = $derived(Math.sign(site.end) * Math.abs(site.rise))

  const parallax: Attachment<SVGSVGElement> = (scene) => {
    if (still || prefersReducedMotion.current) {
      return
    }
    const reel = scene.closest<HTMLElement>('.reel')
    const track = (event: PointerEvent): void => {
      if (event.pointerType === 'touch' || reel?.inert) {
        return
      }
      const across = event.clientX / window.innerWidth
      const down = event.clientY / window.innerHeight
      scene.style.setProperty('--pan', String(2 * across - 1))
      scene.style.setProperty('--tilt', String(down - 0.5))
      scene.style.setProperty('--return', '0s')
    }
    const centre = (): void => {
      scene.style.removeProperty('--return')
      scene.style.removeProperty('--pan')
      scene.style.removeProperty('--tilt')
    }
    const off = [
      on(window, 'pointermove', track, { capture: true }),
      on(document.documentElement, 'pointerleave', centre),
      on(window, 'blur', centre),
    ]
    return () => {
      centre()
      for (const remove of off) {
        remove()
      }
    }
  }
</script>

<svg
  class="landscape"
  class:still
  viewBox="0 0 820 680"
  aria-hidden="true"
  {@attach parallax}
>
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
  <image
    class="plane mist"
    style:--depth="-10px"
    href={mist}
    y="245"
    width="820"
    height="155"
  />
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
  <g class={['plane', index === 2 ? 'crossing' : 'station']}>
    {#key index}
      {@render marker()}
    {/key}
  </g>
</svg>

{#snippet marker()}
  <g transform="translate({site.left} {site.top})">
    <g class="pointer" fill="none" stroke="var(--paper)">
      <circle r="10" />
      <path
        d="M0 0 {bend} {site.rise}H{site.end}"
        pathLength="1"
        class="wire"
      />
    </g>
    <g transform="translate({site.end} {site.rise})">
      <rect x="-17" y="-11" width="34" height="22" fill="var(--signal)" />
      <text y="5" text-anchor="middle">0{index + 1}</text>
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
    filter: drop-shadow(0 1px 1px var(--ink));
  }

  text {
    fill: var(--ink);
    font: 800 15px var(--grotesk);
    font-variant-numeric: tabular-nums;
  }

  @media (prefers-reduced-motion: no-preference) {
    .landscape:not(.still) .plane {
      transition: transform 280ms var(--settle);
    }

    :global(.reel:not([inert])) .landscape .plane {
      will-change: transform;
      transition-duration: var(--return, 280ms);
      transform: translate(
        calc(var(--pan, 0) * var(--depth)),
        calc(var(--tilt, 0) * var(--vertical, var(--depth)))
      );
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

    .landscape:not(.still) .wire {
      stroke-dasharray: 1;
      animation: trace 0.6s var(--settle);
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

  @keyframes trace {
    from {
      stroke-dashoffset: 1;
    }
  }
</style>

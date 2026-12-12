<!--
  @component
  A call to join: a vermilion slab with a large round key. On hover the
  arrow turns and a dark disc spreads from the key behind the lettering.
-->
<script lang="ts">
  import ArrowRight from '@lucide/svelte/icons/arrow-right'

  import { interaction } from './motion.ts'

  import './presets.css'

  interface Props {
    name: string
    text: string
  }

  let { name, text }: Props = $props()

  const follow = interaction<HTMLSpanElement>((gsap, disc) => {
    const arrow = disc.querySelector('span')
    if (!arrow) {
      return
    }
    const move = { duration: 0.3, ease: 'power3.out' }
    const across = gsap.quickTo(arrow, 'x', move)
    const down = gsap.quickTo(arrow, 'y', move)
    const track = (event: PointerEvent): void => {
      const box = disc.getBoundingClientRect()
      across((event.clientX - box.left - box.width / 2) * 0.2)
      down((event.clientY - box.top - box.height / 2) * 0.2)
    }
    const rest = (): void => {
      across(0)
      down(0)
    }
    disc.addEventListener('pointermove', track)
    disc.addEventListener('pointerleave', rest)
    return () => {
      disc.removeEventListener('pointermove', track)
      disc.removeEventListener('pointerleave', rest)
      across.tween.kill()
      down.tween.kill()
    }
  })
</script>

<article class="preset call">
  <h3 class="name">{name}</h3>
  <p class="text secondary">{text}</p>
  <span class="disc" aria-hidden="true" {@attach follow}>
    <span class="arrow"><ArrowRight size="100%" /></span>
  </span>
</article>

<style>
  .call {
    --diameter: clamp(1.6rem, 28cqmin, 2.75rem);
    --centre: calc(var(--pad) + var(--diameter) / 2);
    padding: var(--pad);
    border-radius: 1.25rem 1.25rem 1.25rem 0.25rem;
    background: var(--accent);
    color: var(--ink);
    isolation: isolate;
    transition: color var(--turn);
  }

  .call::before {
    content: '';
    position: absolute;
    inset: 0;
    z-index: -1;
    background: var(--panel);
    clip-path: circle(0 at var(--centre) calc(100% - var(--centre)));
    transition: clip-path var(--turn);
  }

  .text {
    opacity: 0.7;
  }

  .disc {
    display: grid;
    place-items: center;
    flex: none;
    width: var(--diameter);
    aspect-ratio: 1;
    margin-top: auto;
    border-radius: 50%;
    background: var(--ink);
    color: var(--accent);
    transition:
      background-color var(--turn),
      color var(--turn);
  }

  .arrow {
    display: grid;
    width: 55%;
    aspect-ratio: 1;
    pointer-events: none;
  }

  .arrow :global(svg) {
    transition: rotate var(--turn);
  }

  .call:has(.disc:hover, .name:hover) {
    color: var(--paper);
  }

  .call:has(.disc:hover, .name:hover)::before {
    clip-path: circle(145% at var(--centre) calc(100% - var(--centre)));
  }

  .call:has(.disc:hover, .name:hover) .disc {
    color: var(--ink);
    background: var(--accent);
  }

  .call:has(.disc:hover, .name:hover) .arrow :global(svg) {
    rotate: -45deg;
  }

  @media (prefers-reduced-motion: no-preference) {
    .call:has(.disc:hover),
    .call:has(.disc:hover)::before,
    .disc:hover,
    .disc:hover .arrow :global(svg) {
      transition-delay: 120ms;
    }
  }

  @container piece (width < 6rem) {
    .call {
      padding: 0;
      border-radius: 0.25rem;
      justify-content: center;
      align-items: center;
    }

    .disc,
    .text {
      display: none;
    }
  }
</style>

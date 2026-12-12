<!--
  @component
  A call to join: a vermilion slab with a large round key. On hover the
  key is drawn to the pointer, and a dark disc spreads from it across the
  slab as its arrow turns to point the way.
-->
<script lang="ts">
  import ArrowRight from '@lucide/svelte/icons/arrow-right'

  import { hover, interaction, parts } from './motion.ts'

  import './presets.css'

  interface Props {
    name: string
    text: string
  }

  let { name, text }: Props = $props()
</script>

<article
  class="preset call"
  {@attach hover((gsap, node) =>
    gsap
      .timeline({ defaults: { duration: 0.55, ease: 'power3.out' } })
      .to(parts(node, 'spread'), { scale: 1 }, 0)
      .to(parts(node, 'arrow'), { rotate: -45 }, 0)
      .to(
        node,
        { color: getComputedStyle(node).getPropertyValue('--paper') },
        0,
      ),
  )}
  {@attach interaction((gsap, node) => {
    const [key] = parts(node, 'key')
    const x = gsap.quickTo(key, 'x', { duration: 0.4, ease: 'power3' })
    const y = gsap.quickTo(key, 'y', { duration: 0.4, ease: 'power3' })
    const move = (event: PointerEvent): void => {
      const box = key.getBoundingClientRect()
      x(
        (event.clientX -
          (box.left + box.width / 2 - Number(gsap.getProperty(key, 'x')))) *
          0.25,
      )
      y(
        (event.clientY -
          (box.top + box.height / 2 - Number(gsap.getProperty(key, 'y')))) *
          0.25,
      )
    }
    const leave = (): void => {
      x(0)
      y(0)
    }
    node.addEventListener('pointermove', move)
    node.addEventListener('pointerleave', leave)
    return () => {
      node.removeEventListener('pointermove', move)
      node.removeEventListener('pointerleave', leave)
    }
  })}
>
  <h3 class="name">{name}</h3>
  <p class="text secondary">{text}</p>
  <span class="key" data-part="key" aria-hidden="true">
    <span class="spread" data-part="spread"></span>
    <span class="arrow" data-part="arrow"><ArrowRight size="1em" /></span>
  </span>
</article>

<style>
  .call {
    padding: var(--pad);
    border-radius: 1.25rem 1.25rem 1.25rem 0.25rem;
    background: var(--accent);
    color: var(--ink);
    isolation: isolate;
  }

  .name {
    font-size: min(30cqh, 16cqw);
  }

  .text {
    opacity: 0.7;
  }

  .key {
    position: relative;
    display: grid;
    place-items: center;
    width: clamp(1.75rem, 26cqmin, 2.5rem);
    aspect-ratio: 1;
    margin-top: auto;
    border-radius: 50%;
    background: var(--ink);
    color: var(--accent);
    font-size: 0.875rem;
  }

  /* The disc that spreads from the key over the whole slab, behind it. */
  .spread {
    position: absolute;
    z-index: -1;
    width: 3000%;
    aspect-ratio: 1;
    border-radius: 50%;
    background: var(--ink);
    transform: scale(0);
  }

  .arrow {
    display: grid;
  }
</style>

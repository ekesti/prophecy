<!--
  @component
  A line said out loud: large type straight on the ground under a
  hairline, with its credit. No box. On hover the letters ripple up one
  after another.
-->
<script lang="ts">
  import { parts, replay } from './motion.ts'

  import './presets.css'

  interface Props {
    line: string
    credit: string
  }

  let { line, credit }: Props = $props()
</script>

<blockquote class="preset marquee">
  <p
    class="said"
    aria-label={line}
    {@attach replay((gsap, node) =>
      gsap.timeline().to(parts(node, 'letter'), {
        keyframes: { yPercent: [0, -14, 0] },
        duration: 0.5,
        ease: 'sine.inOut',
        stagger: 0.035,
      }),
    )}
  >
    {#each [...line] as letter, index (index)}
      <span class="letter" data-part="letter" aria-hidden="true"
        >{letter}</span
      >
    {/each}
  </p>
  <footer class="small">{credit}</footer>
</blockquote>

<style>
  .marquee {
    justify-content: flex-end;
    padding-top: var(--pad);
    border-top: 1px solid var(--on-ink-2);
  }

  .marquee::before {
    content: '';
    width: 0.55em;
    height: 0.8em;
    margin: 0 0 auto 0.2em;
    background: var(--accent);
    box-shadow: 0.8em 0 var(--accent);
    transform: skewX(-18deg);
  }

  .said {
    display: flex;
    width: fit-content;
    max-width: 100%;
    font: 800 min(30cqh, 13cqw) / 1 var(--grotesk);
    letter-spacing: -0.02em;
    white-space: pre;
  }

  .letter {
    display: inline-block;
    pointer-events: none;
  }
</style>

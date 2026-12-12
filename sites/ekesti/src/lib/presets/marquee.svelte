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

<blockquote
  class="preset marquee"
  {@attach replay((gsap, node) =>
    gsap.timeline().to(parts(node, 'letter'), {
      keyframes: { y: ['0em', '-0.14em', '0em'] },
      duration: 0.5,
      ease: 'sine.inOut',
      stagger: 0.035,
    }),
  )}
>
  <p class="said" aria-label={line}>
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
    padding-top: 0.75rem;
    border-top: 1px solid var(--on-ink-2);
  }

  .said {
    display: flex;
    font: 800 min(30cqh, 13cqw) / 1 var(--grotesk);
    letter-spacing: -0.02em;
    white-space: pre;
  }

  .letter {
    display: inline-block;
  }
</style>

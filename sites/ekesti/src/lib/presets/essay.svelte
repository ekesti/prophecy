<!--
  @component
  An essay: its kicker, a headline set large, the standfirst under it and
  the byline at the foot, on paper. On hover a rule draws under the
  headline and the byline gives way to the way in.
-->
<script lang="ts">
  import ArrowRight from '@lucide/svelte/icons/arrow-right'

  import { hover, parts } from './motion.ts'

  import './presets.css'

  interface Props {
    kicker: string
    title: string
    standfirst: string
    byline: string
    /**
     * Shown in the byline's place on hover: the way in.
     */
    read: string
  }

  let { kicker, title, standfirst, byline, read }: Props = $props()
</script>

<article
  class="preset essay"
  {@attach hover((gsap, node) =>
    gsap
      .timeline({ defaults: { duration: 0.4, ease: 'power3.out' } })
      .to(parts(node, 'rule'), { scaleX: 1 }, 0)
      .to(parts(node, 'byline'), { yPercent: -100 }, 0),
  )}
>
  <span class="small kicker">{kicker}</span>
  <h3 class="title">
    {title}
    <span class="rule" data-part="rule" aria-hidden="true"></span>
  </h3>
  <p class="standfirst secondary">{standfirst}</p>
  <footer class="foot">
    <span class="slide" data-part="byline">
      <span class="small">{byline}</span>
      <span class="small read"
        >{read} <ArrowRight size="1em" aria-hidden="true" /></span
      >
    </span>
  </footer>
</article>

<style>
  .essay {
    padding: var(--pad) calc(var(--pad) * 1.2);
    border-radius: 0.25rem;
    background: var(--paper);
    color: var(--ink);
  }

  .essay .small {
    color: color-mix(in oklab, var(--ink) 58%, var(--paper));
  }

  .essay .kicker {
    color: var(--vermilion);
  }

  .title {
    position: relative;
    align-self: flex-start;
    font: 800 min(16cqh, 9.5cqw) / 1 var(--grotesk);
    letter-spacing: -0.02em;
  }

  .rule {
    position: absolute;
    inset: auto 0 -0.12em;
    height: 0.08em;
    background: var(--vermilion);
    transform: scaleX(0);
    transform-origin: 0 50%;
  }

  .standfirst {
    max-width: 36ch;
    color: color-mix(in oklab, var(--ink) 72%, var(--paper));
  }

  .foot {
    height: 1.35em;
    margin-top: auto;
    overflow: hidden;
    font-size: var(--small);
    line-height: 1.35;
  }

  .slide {
    display: flex;
    flex-direction: column;
  }

  .slide > span {
    display: flex;
    align-items: center;
    gap: 0.3rem;
    height: 1.35em;
  }

  .essay .read {
    color: var(--ink);
  }
</style>

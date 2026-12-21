<!--
  @component
  An essay: its kicker, a headline set large, the standfirst under it and
  the byline at the foot, on paper. On hover a rule draws under the
  headline and the byline gives way to the way in.
-->
<script lang="ts">
  import ArrowRight from '@lucide/svelte/icons/arrow-right'

  import './presets.css'

  interface _Props {
    kicker: string
    title: string
    standfirst: string
    byline: string
    /**
     * Shown in the byline's place on hover: the way in.
     */
    read: string
  }

  let { kicker, title, standfirst, byline, read }: _Props = $props()
</script>

<article class="preset essay">
  <span class="small kicker">{kicker}</span>
  <h3 class="title">{title}</h3>
  <p class="standfirst secondary">{standfirst}</p>
  <footer class="foot">
    <span class="slide">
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

  .title::after {
    content: '';
    position: absolute;
    inset: auto 0 -0.12em;
    height: 0.08em;
    background: var(--ink);
    transform: scaleX(0);
    transform-origin: 0 50%;
    transition: transform var(--turn);
  }

  .essay:has(.title:hover, .foot:hover) .title::after {
    transform: scaleX(1);
  }

  .standfirst {
    max-width: 36ch;
    text-wrap: pretty;
    color: color-mix(in oklab, var(--ink) 72%, var(--paper));
  }

  .foot {
    align-self: flex-start;
    flex: none;
    height: 1.5em;
    margin-top: auto;
    overflow: hidden;
    font-size: var(--small);
    line-height: 1.35;
  }

  .slide {
    display: flex;
    flex-direction: column;
    transition: translate var(--turn);
  }

  .essay:has(.title:hover, .foot:hover) .slide {
    translate: 0 -50%;
  }

  .slide > span {
    display: flex;
    align-items: center;
    gap: 0.3rem;
    height: 1.5em;
  }

  .essay .read {
    color: var(--ink);
  }

  @container piece (height < 10.5rem) or (width < 10rem) {
    .standfirst {
      display: none;
    }

    .title {
      font-size: min(19cqh, 14cqw);
      text-wrap: balance;
    }
  }

  @container piece (height < 6rem) {
    .essay {
      justify-content: center;
    }

    .foot {
      display: none;
    }
  }

  @container (width < 6rem) {
    .essay .kicker {
      font-size: 13cqw;
    }

    .title {
      font-size: 15cqw;
      font-stretch: 65%;
    }
  }
</style>

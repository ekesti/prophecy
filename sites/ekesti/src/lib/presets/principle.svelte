<!--
  @component
  A principle: its ordinal, a statement set large, and a line on what it
  means, with no box: a rule above and the ordinal hung in the margin. On
  hover the statement is marked, a vermilion stroke sweeping behind it.
-->
<script lang="ts">
  import { hover, parts } from './motion.ts'

  import './presets.css'

  interface Props {
    ordinal: string
    statement: string
    gloss: string
  }

  let { ordinal, statement, gloss }: Props = $props()
</script>

<article
  class="preset principle"
  {@attach hover((gsap, node) =>
    gsap.timeline().to(parts(node, 'mark'), {
      backgroundSize: '100% 100%',
      duration: 0.5,
      ease: 'power2.inOut',
    }),
  )}
>
  <span class="ordinal tabular">{ordinal}</span>
  <p class="statement">
    <span class="mark" data-part="mark">{statement}</span>
  </p>
  <p class="gloss secondary">{gloss}</p>
</article>

<style>
  .principle {
    display: grid;
    grid-template: auto 1fr / auto 1fr;
    column-gap: 0.75rem;
    padding-top: 0.6rem;
    border-top: 2px solid var(--on-ink);
  }

  .ordinal {
    grid-row: span 2;
    font: 900 min(30cqh, 24cqw) / 0.8 var(--grotesk);
    font-stretch: 62%;
    color: var(--accent);
  }

  .statement {
    font: 700 min(12cqh, 8cqw) / 1.15 var(--grotesk);
    letter-spacing: -0.01em;
  }

  .mark {
    padding-inline: 0.1em;
    background: linear-gradient(
        color-mix(in oklab, var(--accent) 45%, transparent),
        color-mix(in oklab, var(--accent) 45%, transparent)
      )
      0 85% / 0% 40% no-repeat;
    box-decoration-break: clone;
  }

  .gloss {
    align-self: end;
    color: var(--on-ink-2);
  }
</style>

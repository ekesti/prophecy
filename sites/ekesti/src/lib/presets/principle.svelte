<!--
  @component
  A principle: its ordinal, a statement set large, and a line on what it
  means, with no box: a rule above and the ordinal hung in the margin. On
  hover the statement is marked, a vermilion stroke sweeping behind it.
-->
<script lang="ts">
  import './presets.css'

  interface Props {
    ordinal: string
    statement: string
    gloss: string
  }

  let { ordinal, statement, gloss }: Props = $props()
</script>

<article class="preset principle">
  <span class="ordinal tabular">{ordinal}</span>
  <p class="statement">
    <span class="mark">{statement}</span>
  </p>
  <p class="gloss secondary">{gloss}</p>
</article>

<style>
  .principle {
    display: grid;
    grid-template: auto 1fr / auto 1fr;
    column-gap: 4cqw;
    padding-top: var(--pad);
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
    background: linear-gradient(var(--accent) 0 0) 0 100% / 0% 0.12em
      no-repeat;
    box-decoration-break: clone;
    transition: background-size var(--turn);
  }

  .mark:hover {
    background-size: 100% 0.12em;
  }

  .gloss {
    align-self: end;
    color: var(--on-ink-2);
  }

  @container (width < 6rem) {
    .principle {
      display: flex;
    }

    .statement {
      font-size: 13cqw;
      font-stretch: 65%;
    }
  }
</style>

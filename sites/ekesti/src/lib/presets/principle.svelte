<!--
  @component
  A principle: its ordinal, a statement set large, and a line on what it
  means, with no box: a rule above and the ordinal hung in the margin. On
  hover the statement is marked, a vermilion stroke sweeping behind it.
-->
<script lang="ts">
  import './presets.css'

  interface _Props {
    ordinal: string
    statement: string
    gloss: string
  }

  let { ordinal, statement, gloss }: _Props = $props()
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
    grid-template-rows: auto auto 1fr;
    gap: 0.7em;
    padding: var(--pad);
    background: color-mix(in oklab, var(--ink) 86%, transparent);
    border-top: 2px solid var(--on-ink);
  }

  .ordinal {
    font: 900 min(22cqh, 34cqw) / 0.85 var(--grotesk);
    font-stretch: 62%;
    color: var(--accent);
  }

  .statement {
    font: 700 min(10cqh, 12cqw) / 1.15 var(--grotesk);
    text-wrap: balance;
    letter-spacing: -0.01em;
  }

  .mark {
    background: linear-gradient(var(--paper) 0 0) 0 100% / 0% 0.12em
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

  @container (width < 8rem) or (height < 11rem) {
    .statement {
      font-size: min(14cqw, 14cqh);
      font-stretch: 75%;
    }

    .gloss {
      display: none;
    }
  }
</style>

<!--
  @component
  A definition, as a dictionary sets one: the word, how it is said and
  what it is, then its senses, numbered, in an outlined box with a heavy
  left rule. Each sense comes forward under the pointer.
-->
<script lang="ts">
  import './presets.css'

  interface Props {
    word: string
    /**
     * How it is said.
     */
    said: string
    /**
     * What kind of word it is.
     */
    kind: string
    senses: readonly string[]
  }

  let { word, said, kind, senses }: Props = $props()
</script>

<article class="preset definition">
  <header class="head">
    <h3 class="word">{word}</h3>
    <span class="small">{said}</span>
    <span class="small kind">{kind}</span>
  </header>
  <ol class="senses">
    {#each senses as sense, index (index)}
      <li>
        <span class="small tabular">{index + 1}</span>
        <span>{sense}</span>
      </li>
    {/each}
  </ol>
</article>

<style>
  .definition {
    padding: var(--pad);
    border-left: clamp(2px, 2cqmin, 5px) solid var(--accent);
    box-shadow: inset 0 0 0 1px var(--line);
  }

  .head {
    display: flex;
    flex-wrap: wrap;
    align-items: baseline;
    gap: 0.3em 0.65em;
    padding-bottom: 0.6em;
    border-bottom: 1px solid var(--line);
  }

  .word {
    font: 800 min(16cqh, 11cqw) / 1 var(--grotesk);
    letter-spacing: -0.01em;
  }

  .kind {
    font-style: italic;
  }

  .senses {
    --row-pad: 0.25em;
  }

  li {
    display: flex;
    align-items: baseline;
    gap: 0.7em;
    color: var(--on-ink-2);
    transition: color var(--turn);
  }

  li:first-child,
  li:hover {
    color: var(--on-ink);
  }

  @container (width < 10rem) {
    .head .small {
      display: none;
    }

    .word {
      font-size: min(19cqw, 19cqh);
      font-stretch: 72%;
    }
  }

  @container (height < 6rem) {
    .head {
      padding-bottom: 0.25em;
    }

    .senses {
      --row-pad: 0.05em;
      font-size: min(13cqw, 13cqh);
    }
  }
</style>

<!--
  @component
  A definition, as a dictionary sets one: the word, how it is said and
  what it is, then its senses, numbered, in an outlined box with a heavy
  left rule. Each sense comes forward under the pointer.
-->
<script lang="ts">
  import './presets.css'

  interface _Props {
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

  let { word, said, kind, senses }: _Props = $props()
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

  @container (width < 15rem) {
    .head .small {
      display: none;
    }

    .head {
      padding-bottom: 0.35em;
    }

    .word {
      font-size: clamp(1rem, 11cqw, 1.35rem);
    }
  }

  @container (width < 10rem) {
    .word {
      font-size: min(19cqw, 19cqh);
      font-stretch: 72%;
    }
  }

  @container (height < 8.5rem) {
    .head {
      padding-bottom: 0.3em;
    }

    .senses {
      --row-pad: 0.12em;
      font-size: clamp(0.6875rem, 10cqh, 0.8125rem);
    }
  }

  @container (height < 6.75rem) or ((height < 8.5rem) and (width < 11rem)) {
    li:nth-child(n + 2) {
      display: none;
    }
  }

  @container piece (height >= 10.5rem) and (width >= 13rem) {
    .head .small {
      display: inline;
    }

    .word {
      font-size: min(13cqw, 16cqh);
    }

    .senses {
      font-size: clamp(0.75rem, 7.6cqh, 0.875rem);
    }
  }

  @media (width < 680px) and (max-aspect-ratio: 20/23) {
    @container piece (height >= 7rem) and (width >= 10rem) {
      li:nth-child(n + 2) {
        display: flex;
      }
    }

    @container piece (7rem <= height < 10.5rem) {
      .definition {
        padding-block: 6cqh;
        gap: 3cqh;
      }

      .senses {
        font-size: min(10cqh, 7.3cqw, 0.78rem);
        line-height: 1.25;
      }
    }

    @container piece (height >= 11rem) and (width >= 13rem) {
      .definition {
        gap: 6cqh;
      }

      .senses {
        --row-pad: 0.45em;
        font-size: min(8.3cqh, 7.2cqw, 1rem);
        text-wrap: pretty;
      }
    }
  }

  @container piece (height < 6rem) {
    .definition {
      padding-block: 6px;
      justify-content: center;
    }

    .head {
      border: 0;
      padding: 0;
    }

    .word {
      font-size: min(32cqh, 1.25rem);
    }
  }

  @container piece (height < 4rem) or ((height < 5rem) and (width < 11rem)) {
    .senses,
    .head .kind {
      display: none;
    }

    .head .small:not(.kind) {
      display: block;
    }
  }
</style>

<!--
  @component
  A definition, as a dictionary sets one: the word, how it is said and
  what it is, then its senses, numbered, in an outlined box with a heavy
  left rule. On hover the senses after the first come forward, one after
  another.
-->
<script lang="ts">
  import { hover, parts, tone } from './motion.ts'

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

<article
  class="preset definition"
  {@attach hover((gsap, node) =>
    gsap.timeline().to(parts(node, 'sense'), {
      color: tone(node, 'paper'),
      x: '0.2rem',
      duration: 0.3,
      ease: 'power2.out',
      stagger: 0.08,
    }),
  )}
>
  <header class="head">
    <h3 class="word">{word}</h3>
    <span class="small">{said}</span>
    <span class="small kind">{kind}</span>
  </header>
  <ol class="senses">
    {#each senses as sense, index (index)}
      <li data-part={index ? 'sense' : undefined} class={{ first: !index }}>
        <span class="small tabular">{index + 1}</span>
        <span>{sense}</span>
      </li>
    {/each}
  </ol>
</article>

<style>
  .definition {
    padding: var(--pad);
    border-left: 0.3rem solid var(--accent);
    box-shadow: inset 0 0 0 1px var(--line);
  }

  .head {
    display: flex;
    flex-wrap: wrap;
    align-items: baseline;
    gap: 0.25rem 0.6rem;
    padding-bottom: 0.5rem;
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
    display: flex;
    flex-direction: column;
    gap: 0.35rem;
  }

  li {
    display: flex;
    gap: 0.5rem;
    color: var(--on-ink-2);
  }

  li.first {
    color: var(--on-ink);
  }
</style>

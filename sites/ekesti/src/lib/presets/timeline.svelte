<!--
  @component
  News: dated entries hung from a rail, in a dashed frame with square
  corners. Each entry on hover fills its node and steps its title out, to
  say it opens.
-->
<script lang="ts">
  import { hover, parts, tone } from './motion.ts'

  import './presets.css'

  interface Props {
    label: string
    entries: readonly (readonly [string, string])[]
  }

  let { label, entries }: Props = $props()

  const entry = hover<HTMLLIElement>((gsap, node) =>
    gsap
      .timeline({ defaults: { duration: 0.3, ease: 'power3.out' } })
      .to(
        parts(node, 'node'),
        { backgroundColor: tone(node, 'vermilion-on-ink'), scale: 1.3 },
        0,
      )
      .to(parts(node, 'title'), { x: '0.25rem' }, 0),
  )
</script>

<article class="preset timeline">
  <span class="small">{label}</span>
  <ol class="rail">
    {#each entries as [date, title] (title)}
      <li {@attach entry}>
        <span class="node" data-part="node" aria-hidden="true"></span>
        <span class="small tabular">{date}</span>
        <span class="title" data-part="title">{title}</span>
      </li>
    {/each}
  </ol>
</article>

<style>
  .timeline {
    padding: var(--pad);
    outline: 1px dashed color-mix(in oklab, var(--paper) 22%, transparent);
    outline-offset: -1px;
  }

  .rail {
    display: flex;
    flex: 1;
    flex-direction: column;
    justify-content: space-around;
    min-height: 0;
    margin-left: 0.3rem;
    border-left: 1px solid var(--on-ink-2);
  }

  li {
    position: relative;
    display: grid;
    grid-template-columns: 34% 1fr;
    align-items: baseline;
    padding-left: 1rem;
  }

  .node {
    position: absolute;
    top: 0.35em;
    left: calc(-0.3rem - 0.5px);
    width: 0.6rem;
    aspect-ratio: 1;
    border: 1px solid var(--on-ink-2);
    border-radius: 50%;
    background: var(--ink);
  }

  .title {
    font-weight: 600;
  }
</style>

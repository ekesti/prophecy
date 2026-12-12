<!--
  @component
  An index of links: numbered rows between hairlines, with no box. Each
  row on hover fills from the left behind its text, and its arrow steps
  out of its corner.
-->
<script lang="ts">
  import ArrowUpRight from '@lucide/svelte/icons/arrow-up-right'

  import { hover, parts, tone } from './motion.ts'

  import './presets.css'

  interface Props {
    label: string
    links: readonly string[]
  }

  let { label, links }: Props = $props()

  const row = hover<HTMLLIElement>((gsap, node) =>
    gsap
      .timeline({ defaults: { duration: 0.35, ease: 'power3.out' } })
      .to(parts(node, 'fill'), { scaleX: 1 }, 0)
      .to(parts(node, 'arrow'), { x: 3, y: -3 }, 0)
      .to(node, { color: tone(node, 'ink') }, 0),
  )
</script>

<nav class="preset index">
  <span class="small">{label}</span>
  <ol>
    {#each links as link, index (link)}
      <li {@attach row}>
        <span class="fill" data-part="fill" aria-hidden="true"></span>
        <span class="small tabular"
          >{String(index + 1).padStart(2, '0')}</span
        >
        <span class="link">{link}</span>
        <span class="arrow" data-part="arrow">
          <ArrowUpRight size="1em" strokeWidth={1.75} aria-hidden="true" />
        </span>
      </li>
    {/each}
  </ol>
</nav>

<style>
  .index {
    padding-top: 0.25rem;
  }

  li {
    position: relative;
    display: flex;
    align-items: center;
    gap: 0.6rem;
    padding: clamp(0.3rem, 3cqh, 0.5rem) 0.25rem;
    border-bottom: 1px solid var(--line);
    font-weight: 600;
  }

  li > :not(.fill) {
    position: relative;
  }

  .fill {
    position: absolute;
    inset: 0;
    background: var(--accent);
    transform: scaleX(0);
    transform-origin: 0 50%;
  }

  li:hover .small {
    color: inherit;
  }

  .link {
    flex: 1;
    min-width: 0;
    overflow: hidden;
    text-overflow: ellipsis;
    white-space: nowrap;
  }

  .arrow {
    display: grid;
  }
</style>

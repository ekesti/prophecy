<!--
  @component
  An index of links: numbered rows between hairlines, with no box. Each
  row on hover fills from the left behind its text, and its arrow steps
  out of its corner.
-->
<script lang="ts">
  import ArrowUpRight from '@lucide/svelte/icons/arrow-up-right'

  import './presets.css'

  interface Props {
    label: string
    links: readonly string[]
  }

  let { label, links }: Props = $props()
</script>

<nav class="preset index">
  <span class="small">{label}</span>
  <ol>
    {#each links as link, index (link)}
      <li>
        <span class="small tabular"
          >{String(index + 1).padStart(2, '0')}</span
        >
        <span class="link">{link}</span>
        <span class="arrow">
          <ArrowUpRight size="1em" strokeWidth={1.75} aria-hidden="true" />
        </span>
      </li>
    {/each}
  </ol>
</nav>

<style>
  .index {
    padding-top: 1.5cqmin;
  }

  ol {
    display: grid;
    grid-auto-rows: 1fr;
    flex: 1;
    min-height: 0;
  }

  li {
    position: relative;
    isolation: isolate;
    display: flex;
    align-items: center;
    gap: 0.6em;
    padding: 0 0.45em;
    border-bottom: 1px solid var(--line);
    font-weight: 600;
    transition: color var(--turn);
  }

  li::before {
    content: '';
    position: absolute;
    z-index: -1;
    inset: 0;
    background: var(--accent);
    transform: scaleX(0);
    transform-origin: 0 50%;
    transition: transform var(--turn);
  }

  li:hover::before {
    transform: scaleX(1);
  }

  li:hover {
    color: var(--ink);
  }

  li:hover .small {
    color: inherit;
  }

  .link {
    min-width: 0;
    overflow: hidden;
    text-overflow: ellipsis;
    white-space: nowrap;
  }

  .arrow {
    display: grid;
    margin-left: auto;
  }

  .arrow :global(svg) {
    transition: translate var(--turn);
  }

  li:hover .arrow :global(svg) {
    translate: 12% -12%;
  }

  @container (width < 6rem) {
    li {
      padding: 0;
      font-size: min(15cqw, 15cqh);
    }

    li .small {
      display: none;
    }
  }
</style>

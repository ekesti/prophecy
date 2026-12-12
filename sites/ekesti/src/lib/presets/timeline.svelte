<!--
  @component
  News: dated entries hung from a rail, in a dashed frame with square
  corners. Each entry on hover fills its node and steps its title out, to
  say it opens.
-->
<script lang="ts">
  import './presets.css'

  interface Props {
    label: string
    entries: readonly (readonly [string, string])[]
  }

  let { label, entries }: Props = $props()
</script>

<article class="preset timeline">
  <span class="small">{label}</span>
  <ol class="rail">
    {#each entries as [date, title] (title)}
      <li>
        <span class="node" aria-hidden="true"></span>
        <span class="small tabular">{date}</span>
        <span class="title">{title}</span>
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
    min-height: 0;
    margin-left: 0.3rem;
    border-left: 1px solid var(--on-ink-2);
  }

  li {
    position: relative;
    flex: 1;
    display: grid;
    grid-template-columns: max(34%, 5em) 1fr;
    align-content: center;
    align-items: baseline;
    justify-items: start;
    padding-left: 1.1em;
  }

  .node {
    position: absolute;
    top: 50%;
    left: -0.5px;
    translate: -50% -50%;
    width: 0.7em;
    aspect-ratio: 1;
    border: 1px solid var(--on-ink-2);
    border-radius: 50%;
    background: var(--ink);
    transition:
      scale var(--turn),
      background-color var(--turn);
  }

  .title {
    font-weight: 600;
    transition:
      color var(--turn),
      text-indent var(--turn);
  }

  li:hover .node {
    scale: 1.25;
    background: var(--accent);
    border-color: var(--accent);
  }

  li:hover .title {
    text-indent: 0.25em;
    color: var(--accent);
  }

  @container (width < 9rem) {
    li {
      grid-template-columns: 1fr;
      font-size: min(14cqw, 12cqh);
    }

    li .small {
      display: none;
    }
  }
</style>

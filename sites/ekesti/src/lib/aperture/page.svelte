<!--
  @component
  A frame's page: its title and lines, set in plate units to fill the hole.
  The page in the hole draws it, and so does its still on the film, hidden
  from assistive tech there, so the two are one picture as they hand over.
-->
<script lang="ts">
  import type { Frame } from './frames.ts'

  interface Props {
    frame: Pick<Frame, 'title' | 'lines'>
    /**
     * A copy for show, as on the film: no heading, and hidden from
     * assistive tech.
     */
    hidden?: boolean
  }

  let { frame, hidden = false }: Props = $props()
</script>

<article class="page" aria-hidden={hidden || undefined}>
  <svelte:element this={hidden ? 'p' : 'h1'} class="title"
    >{frame.title}</svelte:element
  >
  {#if frame.lines.length > 1}
    <ul>
      {#each frame.lines as line, index (index)}
        <li>{line}</li>
      {/each}
    </ul>
  {:else}
    <p>{frame.lines[0]}</p>
  {/if}
</article>

<style>
  .page {
    display: grid;
    gap: calc(4 * var(--u));
  }

  .title {
    color: var(--on-ink);
    font-size: max(1.25rem, 10 * var(--u));
    font-weight: 800;
    font-stretch: 72%;
    line-height: 0.95;
    letter-spacing: -0.015em;
    text-wrap: balance;
  }

  p:not(.title),
  li {
    font-size: max(0.8125rem, 3.4 * var(--u));
    line-height: 1.45;
    color: var(--on-ink-2);
  }
</style>

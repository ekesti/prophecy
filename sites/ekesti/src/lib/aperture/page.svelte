<!--
  @component
  A frame's page, laid out to the hole's shape: the hole's box is x 198 to
  362 and y 12 to 148, and the plate's chevron cuts into its left side, 55
  deep at the top and foot and nothing at mid-height. So the page runs in
  three bands that follow it: the section's note and lead along the top,
  clear of the chevron; the title at mid-height, where the hole is widest,
  reaching into its point; and the entries along the foot, again clear of
  it. The page in the hole draws it, and so does its still on the film,
  hidden from assistive tech there, so the two are one picture as they hand
  over.

  Units are the plate's, counted from the hole box's top left (198, 12).
-->
<script lang="ts">
  import type { Frame } from './frames.ts'

  interface Props {
    frame: Pick<Frame, 'note' | 'title' | 'lead' | 'items'>
    /**
     * A copy for show, as on the film: no heading, no links, and hidden
     * from assistive tech.
     */
    hidden?: boolean
  }

  let { frame, hidden = false }: Props = $props()
</script>

<article class="page" aria-hidden={hidden || undefined}>
  <div class="middle">
    <svelte:element this={hidden ? 'p' : 'h1'} class="title"
      >{frame.title}</svelte:element
    >
  </div>

  <div class="top">
    <p class="note">▸ {frame.note}</p>
    <p class="lead">{frame.lead}</p>
  </div>

  <ul class="foot" style:--count={Math.max(frame.items.length, 3)}>
    {#each frame.items as item (item.name)}
      <li>
        <svelte:element
          this={item.href && !hidden ? 'a' : 'span'}
          class={['item', { link: item.href }]}
          href={hidden ? undefined : item.href}
        >
          <span class="name">{item.name}</span>
          {#if item.detail}
            <span class="detail">{item.detail}</span>
          {/if}
        </svelte:element>
      </li>
    {/each}
  </ul>
</article>

<style>
  .page {
    position: absolute;
    inset: 0;
    color: var(--on-ink);
  }

  /* Along the top: from x 256, clear of the chevron, which reaches x 249 there. */
  .top {
    position: absolute;
    left: calc(58 * var(--u));
    right: calc(12 * var(--u));
    top: calc(12 * var(--u));
    display: flex;
    flex-direction: column;
    gap: calc(2.4 * var(--u));
  }

  .note {
    font: 500 max(0.625rem, 2.4 * var(--u)) / 1 var(--mono);
    letter-spacing: 0.14em;
    text-transform: uppercase;
    color: var(--vermilion-on-ink);
  }

  .lead {
    max-width: 34ch;
    font-size: max(0.8125rem, 3.4 * var(--u));
    line-height: 1.35;
    color: var(--on-ink-2);
    text-wrap: pretty;
  }

  /*
    At mid-height, y 54 to 106 on the plate: from x 222, into the hole's
    point, which the chevron clears to x 216 at that band's edges.
  */
  .middle {
    position: absolute;
    left: calc(24 * var(--u));
    right: calc(12 * var(--u));
    top: calc(42 * var(--u));
    height: calc(52 * var(--u));
    display: flex;
    align-items: center;
  }

  .title {
    font-size: max(1.5rem, 13 * var(--u));
    font-weight: 800;
    font-stretch: 68%;
    line-height: 0.92;
    letter-spacing: -0.015em;
    text-transform: uppercase;
    text-wrap: balance;
  }

  /* Along the foot: from x 256 again, in as many columns as entries, three at the least. */
  .foot {
    position: absolute;
    left: calc(58 * var(--u));
    right: calc(12 * var(--u));
    bottom: calc(10 * var(--u));
    display: grid;
    grid-template-columns: repeat(var(--count), minmax(0, 1fr));
    gap: calc(3 * var(--u));
    margin: 0;
    padding: 0;
    list-style: none;
  }

  .item {
    display: flex;
    flex-direction: column;
    gap: calc(1.6 * var(--u));
    padding-top: calc(2.2 * var(--u));
    border-top: calc(0.8 * var(--u)) solid
      color-mix(in oklab, var(--paper) 22%, transparent);
    color: inherit;
    text-decoration: none;
    transition: border-color 0.24s var(--settle);
  }

  .link {
    border-top-color: var(--on-ink);
  }

  a.item:hover,
  a.item:focus-visible {
    border-top-color: var(--vermilion-on-ink);
  }

  a.item:focus-visible {
    outline: calc(0.5 * var(--u)) solid var(--vermilion-on-ink);
    outline-offset: calc(1 * var(--u));
  }

  .name {
    font: 800 max(0.75rem, 4 * var(--u)) / 1 var(--grotesk);
    font-stretch: 70%;
    letter-spacing: 0.01em;
    text-transform: uppercase;
    text-wrap: balance;
  }

  .detail {
    font: 500 max(0.5625rem, 2.2 * var(--u)) / 1 var(--mono);
    letter-spacing: 0.12em;
    text-transform: uppercase;
    color: var(--on-ink-2);
  }

  a.item:hover .detail {
    color: var(--vermilion-on-ink);
  }
</style>

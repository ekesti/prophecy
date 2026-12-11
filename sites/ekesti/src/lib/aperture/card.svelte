<!--
  @component
  The frame card, set in the K's negative space (58 × 112 units, x 132 to
  190), paper printed in ink: non-number elements per film frame — a
  kicker and status, a Swiss technical emblem, descriptor lines, a line of
  station glyphs, a visual gauge of the reel and a colophon caption. The
  frame's number, name and note sit outside the plate in the index margins.
-->
<script lang="ts">
  import Glyphs from '#lib/station/glyphs.svelte'

  import Emblem from './emblem.svelte'
  import type { Frame } from './frames.ts'
  import Slot from './slot.svelte'

  interface Props {
    frames: readonly Frame[]
    /**
     * The frame shown: the page's own, or the one in the gate in the index.
     */
    shown: Frame
  }

  let { frames, shown }: Props = $props()
</script>

<div class="card">
  <span class="kicker">
    <span class="kicker-lead">
      <span class="arrow">▸</span>
      <Slot key="k-kicker" class="kicker-word">{shown.kicker}</Slot>
    </span>
    <Slot key="k-status" anchor="end" class="kicker-status">
      {shown.status}
    </Slot>
  </span>

  <Emblem kind={shown.emblem} />

  <ul class="tags">
    {#each shown.tags as tag, index (index)}
      <li>
        <Slot key="k-tag-{index}" class="tag">{tag}</Slot>
      </li>
    {/each}
  </ul>

  <Glyphs text={shown.glyphs} class="card-glyphs" />

  <span class="gauge">
    {#each frames as item (item.path)}
      <span class={['tick', { lit: item === shown }]}></span>
    {/each}
  </span>
  <Slot key="k-caption" class="caption">{shown.caption}</Slot>
</div>

<style>
  .card {
    position: absolute;
    inset: 0;
    display: flex;
    flex-direction: column;
    color: var(--ink);
  }

  .kicker {
    display: flex;
    justify-content: space-between;
    align-items: baseline;
    gap: calc(2 * var(--u));
    padding-bottom: calc(2 * var(--u));
    border-bottom: max(1px, 0.5 * var(--u)) solid var(--ink);
    font: 600 max(0.5625rem, 2.4 * var(--u)) / 1 var(--mono);
    letter-spacing: 0.12em;
    text-transform: uppercase;
  }

  .kicker-lead {
    display: flex;
    align-items: baseline;
    gap: calc(1.2 * var(--u));
    min-width: 0;
  }

  .arrow {
    color: var(--vermilion);
  }

  .card :global(.kicker-status) {
    color: var(--ink-3);
  }

  .tags {
    display: flex;
    flex-direction: column;
    margin-top: calc(3.5 * var(--u));
    border-top: max(1px, 0.4 * var(--u)) solid
      color-mix(in oklab, var(--ink) 20%, transparent);
  }

  .tags li {
    padding-block: calc(1.6 * var(--u));
    border-bottom: max(1px, 0.4 * var(--u)) solid
      color-mix(in oklab, var(--ink) 20%, transparent);
  }

  .card :global(.tag) {
    font: 600 max(0.5625rem, 2.7 * var(--u)) / 1.2 var(--grotesk);
    font-stretch: 86%;
    letter-spacing: 0.03em;
    text-transform: uppercase;
    color: var(--ink);
  }

  .card :global(.card-glyphs) {
    margin-top: calc(4 * var(--u));
    height: calc(3 * var(--u));
    width: auto;
    align-self: flex-start;
    max-width: 100%;
    color: var(--ink);
    opacity: 0.35;
  }

  .gauge {
    display: flex;
    gap: calc(1.5 * var(--u));
    margin-top: auto;
  }

  .tick {
    flex: 1;
    height: calc(2.5 * var(--u));
    background: color-mix(in oklab, var(--ink) 18%, transparent);
    transition: background-color 0.35s var(--settle);
  }

  .tick.lit {
    background: var(--ink);
  }

  .card :global(.caption) {
    margin-top: calc(2.5 * var(--u));
    font: 500 max(0.5rem, 2.2 * var(--u)) / 1 var(--mono);
    letter-spacing: 0.12em;
    text-transform: uppercase;
    color: var(--ink-3);
  }
</style>

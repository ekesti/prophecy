<!--
  @component
  The E's three ink arms, each carrying one fact about the frame, its value
  set large under a small label. The arms run from x 54: the top one y 12
  to 45, the middle one 65 to 95 and the bottom one 115 to 148. Its lines
  roll when the frame changes.
-->
<script lang="ts">
  import type { Frame } from './frames.ts'
  import Slot from './slot.svelte'

  interface Props {
    facts: Frame['facts']
  }

  let { facts }: Props = $props()
</script>

{#each facts as [term, value], index (index)}
  <div class="arm">
    <Slot key="e-{index}-term" class="term">{term}</Slot>
    <Slot key="e-{index}-value" class="value">{value}</Slot>
  </div>
{/each}

<style>
  .arm {
    position: absolute;
    left: 0;
    right: 0;
    display: flex;
    flex-direction: column;
    justify-content: center;
    gap: calc(1.5 * var(--u));
    height: calc(24 * var(--u));
    color: var(--on-ink);
  }

  .arm:nth-child(1) {
    top: calc(17 * var(--u));
  }

  .arm:nth-child(2) {
    top: calc(68 * var(--u));
  }

  .arm:nth-child(3) {
    top: calc(119.5 * var(--u));
  }

  .arm :global(.term) {
    font: 600 max(0.5rem, 2.2 * var(--u)) / 1 var(--mono);
    letter-spacing: 0.14em;
    text-transform: uppercase;
    color: var(--vermilion-on-ink);
  }

  .arm :global(.value) {
    font: 800 calc(9 * var(--u)) / 1 var(--grotesk);
    font-stretch: 70%;
    letter-spacing: 0.005em;
    text-transform: uppercase;
  }
</style>

<script lang="ts">
  import type { ClassValue } from 'svelte/elements'

  import { GLYPH_HEIGHT, line } from './script.ts'

  interface Props {
    text: string
    class?: ClassValue
  }

  let { text, class: classes }: Props = $props()

  const drawn = $derived(line(text))
</script>

<!-- Station script: texture, never meaning. Sized by font-size: 1em tall. -->
<svg
  class={['glyphs', classes]}
  viewBox="0 0 {drawn.width} {GLYPH_HEIGHT}"
  width={drawn.width}
  height={GLYPH_HEIGHT}
  aria-hidden="true"
>
  {#each drawn.cells as [x, y, w, h], i (i)}
    <rect {x} {y} width={w} height={h} />
  {/each}
</svg>

<style>
  .glyphs {
    display: inline-block;
    width: auto;
    height: 0.9em;
    fill: currentColor;
    shape-rendering: crispEdges;
    vertical-align: -0.05em;
  }
</style>

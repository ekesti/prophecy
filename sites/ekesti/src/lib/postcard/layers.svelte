<svelte:options namespace="svg" />

<script lang="ts">
  import type { Plate } from './art.ts'

  let { plate }: { plate: Plate } = $props()
</script>

{#each plate as layer, index (index)}
  {@const [left, top, width, height] = layer.box}
  <image
    href={layer.image}
    x={left}
    y={top}
    {width}
    {height}
    opacity={layer.alpha}
    preserveAspectRatio="none"
  />
{/each}

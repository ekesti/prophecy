<script lang="ts">
  import { barcode } from './script.ts'

  interface Props {
    value: string
    class?: string
  }

  let { value, class: classes = '' }: Props = $props()

  const bars = $derived.by(() => {
    const widths = barcode(value)
    const drawn: { x: number; w: number }[] = []
    let x = 0

    widths.forEach((w, i) => {
      if (i % 2 === 0) drawn.push({ x, w })
      x += w
    })

    return { drawn, width: x }
  })
</script>

<svg
  class={['barcode', classes]}
  viewBox="0 0 {bars.width} 10"
  preserveAspectRatio="none"
  aria-hidden="true"
>
  {#each bars.drawn as bar, i (i)}
    <rect x={bar.x} width={bar.w} height="10" />
  {/each}
</svg>

<style>
  .barcode {
    width: 100%;
    height: 100%;
    fill: currentColor;
    shape-rendering: crispEdges;
  }
</style>

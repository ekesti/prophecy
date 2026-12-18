<script lang="ts">
  import { LEAD } from '#lib/brand/mark.ts'
  import { line } from '#lib/station/script.ts'

  import type { Plate } from './art.ts'
  import { type Design, scenes } from './design.ts'
  import Layers from './layers.svelte'
  import {
    INK,
    type Metrics,
    PAPER,
    description,
    fit,
    headline,
    layout,
    palette,
    picture,
  } from './print.ts'

  interface Props {
    design: Design
    plate: Plate
    metrics: Metrics
  }

  let { design, plate, metrics }: Props = $props()
  const scene = $derived(scenes[design.scene])
  const page = $derived(layout(design))
  const frame = $derived(page.window)
  const art = $derived(picture(design, frame))
  const colors = $derived(palette(design))
  const title = $derived(headline(metrics, design.title, page.title))
  const caption = $derived(
    description(metrics, design.caption, page.caption),
  )
  const imprint_scale = $derived.by(() => {
    metrics.font = '700 20px "Archivo Variable"'
    return fit(metrics, design.imprint, page.imprint.width - 132)
  })
  const script = line('ekesti labs')
</script>

<svg
  xmlns="http://www.w3.org/2000/svg"
  width={page.format.width}
  height={page.format.height}
  viewBox="0 0 {page.width} {page.height}"
  role="img"
  fill={colors.type}
  font-family="Archivo Variable, sans-serif"
  font-weight="650"
  text-rendering="geometricPrecision"
>
  <title>{design.title} — {scene.name} postcard</title>
  <defs>
    <clipPath id="postcard-window"><path d={art.path} /></clipPath>
    <linearGradient id="postcard-shade" x1="0" y1="0" x2="0" y2="1">
      <stop offset="0" stop-color={INK} stop-opacity="0" />
      <stop offset="1" stop-color={INK} stop-opacity="0.96" />
    </linearGradient>
  </defs>
  <rect width={page.width} height={page.height} fill={colors.ground} />
  <path
    d={LEAD}
    fill-rule="evenodd"
    transform="translate(52 44) scale(.26)"
  />
  <text x="130" y="77" font-size="34">Ekesti Labs</text>

  <g transform="translate({frame.left} {frame.top})">
    <path
      d={art.path}
      fill={INK}
      stroke={design.stock === 'ink' ? '#827c70' : 'none'}
      stroke-width="1.5"
    />
    <g clip-path="url(#postcard-window)">
      <g transform={art.transform}>
        <Layers {plate} />
        {#if art.marker}
          <g transform={art.marker} fill={scene.light}>
            <circle r="10" stroke={PAPER} fill="none" />
            <circle r="3" />
            <path d="M7 -7 32 -32H70" stroke={PAPER} fill="none" />
            <rect x="70" y="-43" width="34" height="22" />
            <text x="79" y="-27" font-size="14" fill={INK}
              >{scene.number}</text
            >
          </g>
        {/if}
      </g>
      <rect
        y={frame.height - 105}
        width={frame.width}
        height="105"
        fill="url(#postcard-shade)"
      />
      <g fill={PAPER} transform="translate(0 {frame.height - 26})">
        <text x={art.cut + 28} font-size="15"
          >FIG. {scene.number}　/　{scene.name.toUpperCase()}</text
        >
        {#each Array(21) as _, tick (tick)}
          {@const height = tick % 5 ? 6 : 14}
          <rect
            x={frame.width - 26 - tick * 5}
            y={-height}
            width="1.5"
            {height}
          />
        {/each}
      </g>
    </g>
  </g>

  <g
    transform="translate({page.title
      .left} {title.top}) scale({title.scale} 1)"
    font-size={title.size}
    font-weight="900"
  >
    {#each title.lines as row, index (index)}
      <text
        x={-title.size * 0.025}
        y={title.size * (0.78 + index * 0.85)}
        fill={index === title.lines.length - 1
          ? colors.accent
          : colors.type}>{row}</text
      >
    {/each}
  </g>
  <g font-size={caption.size} font-weight="480">
    {#each caption.lines as row, index (index)}
      <text
        transform="translate({page.caption
          .left} {row.baseline}) scale({row.scale} 1)">{row.text}</text
      >
    {/each}
  </g>
  <g transform="translate({page.imprint.left} {page.imprint.top})">
    <rect width={page.imprint.width} height="1.4" opacity="0.42" />
    <text
      y="35"
      font-size="20"
      font-weight="700"
      transform="scale({imprint_scale} 1)">{design.imprint}</text
    >
    <g
      transform="translate({page.imprint.width -
        script.width * 1.8} 20) scale(1.8)"
    >
      {#each script.cells as [left, top, width, height], index (index)}
        <rect x={left} y={top} {width} {height} />
      {/each}
    </g>
  </g>
  {#if design.stamp}
    <g
      transform="translate({page.stamp.left} {page.stamp
        .top}) rotate(-10.89)"
      fill={colors.accent}
    >
      <circle r="77" fill={colors.ground} />
      <g stroke={colors.accent} fill="none">
        <circle r="71" stroke-width="2.5" />
        <circle r="48" stroke-width="1.5" />
        {#each [-10, 0, 10] as offset (offset)}
          <path
            d="M-32 0C-11 -17 11 17 32 0"
            transform="translate(0 {offset})"
            stroke-width="4"
          />
        {/each}
      </g>
      {#each [1, -1] as side (side)}
        {@const text = side === 1 ? 'EKESTI LABS' : 'FIELD POST'}
        {#each Array.from(text) as char, index (index)}
          <text
            transform="rotate({(index - (text.length - 1) / 2) *
              side *
              13.465})"
            text-anchor="middle"
            font-size="14"
            y={5 - 59 * side}>{char}</text
          >
        {/each}
        <rect x={side * 59 - 3} y="-3" width="6" height="6" />
      {/each}
    </g>
  {/if}
</svg>

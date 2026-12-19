<!--
  @component
  `::blueprint` — a technical drawing described only by data, set straight
  on the page: no sheet, no frame. Parts sit on graph paper that fades out
  at its edges, in grid units; wires route between them, dimension lines
  measure them, notes point at them, and orbit, target and axis marks
  dress the drawing. `projection = "iso"` lays the parts out as
  an exploded isometric stack. The drawing is complete on the server;
  lines draw in and signals run once it scrolls into view, and pointing at
  a part lights what connects to it. At rest the drawing idles: a scan
  passes down an isometric stack, pins ping in step, signals keep running
  and orbits turn.
-->
<script lang="ts">
  import type { Attachment } from 'svelte/attachments'

  import {
    plan_blueprint,
    type DimSpec,
    type LinkSpec,
    type MarkSpec,
    type NoteSpec,
    type PartSpec,
    type PlannedLink,
    type PlannedPart,
    type Point,
  } from './plan.ts'

  interface Props {
    readonly grid?: Point
    readonly projection?: 'plan' | 'iso'
    readonly origin?: Point
    readonly parts?: readonly PartSpec[]
    readonly wires?: readonly LinkSpec[]
    readonly dims?: readonly DimSpec[]
    readonly notes?: readonly NoteSpec[]
    readonly marks?: readonly MarkSpec[]
    /**
     * What the drawing shows, for screen readers.
     */
    readonly label?: string
    readonly class?: string
  }

  let {
    grid,
    projection,
    origin,
    parts = [],
    wires = [],
    dims = [],
    notes = [],
    marks = [],
    label,
    class: className = '',
  }: Props = $props()

  const id = $props.id()
  const plan = $derived(
    plan_blueprint({
      ...(grid ? { grid } : {}),
      ...(projection ? { projection } : {}),
      ...(origin ? { origin } : {}),
      parts,
      wires,
      dims,
      notes,
      marks,
    }),
  )

  let focus = $state<string | undefined>()

  const lit = (keys: readonly (string | undefined)[]): boolean =>
    focus !== undefined && keys.includes(focus)

  /* Isometric plates scan from the top down: each plate's turn. */
  const plates = $derived(
    plan.parts.filter((part) => part.plane && part.kind !== 'label'),
  )
  const turn = (key: string | undefined): number | undefined => {
    const at = plates.findIndex((part) => part.key === key)

    return at < 0 ? undefined : plates.length - 1 - at
  }

  const fill = (part: PlannedPart): string =>
    part.fill === 'none' || part.fill === 'solid'
      ? ''
      : `url(#${id}-${part.fill})`

  interface Placed {
    readonly label: Point
    readonly note: Point
  }

  /* Where a part's words go. On an isometric plate they run along its
     front edge, the strip the plate above leaves in view. */
  const place = (part: PlannedPart): Placed => {
    const { x, y, w, h } = part.rect
    const noted = Boolean(part.spec.note)

    if (part.plane) {
      return {
        label: [x + 12, y + h - (noted ? 22 : 12)],
        note: [x + 12, y + h - 9],
      }
    }
    const left = part.kind === 'circle' ? x + w / 2 : x + 10
    const middle = y + h / 2

    return {
      label: [left, noted ? middle - 2 : middle + 4.5],
      note: [left, middle + 12],
    }
  }

  const REDUCED = '(prefers-reduced-motion: reduce)'

  /* Arms the draw-in only when script runs, then plays it once in view.
     Pointing at a part lights its wires and notes. */
  const stage: Attachment<HTMLElement> = (node) => {
    const over = (event: Event) => {
      const part = (event.target as Element).closest<SVGElement>(
        '[data-part]',
      )

      focus = part?.dataset.part
    }
    const leave = () => {
      focus = undefined
    }
    node.addEventListener('pointerover', over)
    node.addEventListener('pointerleave', leave)
    const observer = new IntersectionObserver(
      ([entry]) => {
        if (entry?.isIntersecting) {
          node.classList.add('is-live')
          observer.disconnect()
        }
      },
      { threshold: 0.25 },
    )

    if (!matchMedia(REDUCED).matches) {
      node.classList.add('is-armed')
      observer.observe(node)
    }
    return () => {
      observer.disconnect()
      node.removeEventListener('pointerover', over)
      node.removeEventListener('pointerleave', leave)
    }
  }
</script>

{#snippet wire(link: PlannedLink, index: number)}
  <g
    class="bp-link is-{link.style}"
    class:is-lit={lit(link.ends)}
    style:--i={index}
  >
    <path
      class="bp-draw"
      d={link.d}
      pathLength="1"
      marker-end={link.arrow ? `url(#${id}-arrow)` : undefined}
    />
    {#if link.style === 'signal'}
      <path class="bp-pulse" d={link.d} pathLength="1" />
    {/if}
    {#if link.label && link.labelAt}
      <text
        class="bp-link-label bp-halo"
        x={link.labelAt[0]}
        y={link.labelAt[1] - 6}
        aria-hidden="true"
      >
        {link.label}
      </text>
      <text
        class="bp-link-label"
        x={link.labelAt[0]}
        y={link.labelAt[1] - 6}
      >
        {link.label}
      </text>
    {/if}
  </g>
{/snippet}

<figure
  class="p-blueprint {className}"
  class:is-iso={plan.iso}
  class:has-focus={focus !== undefined}
  {@attach stage}
>
  <svg
    viewBox="0 0 {plan.width} {plan.height}"
    role="img"
    aria-label={label}
  >
    <defs>
      <pattern
        id="{id}-minor"
        width="20"
        height="20"
        patternUnits="userSpaceOnUse"
        x={plan.field.x}
        y={plan.field.y}
      >
        <path d="M 20 0 V 20 M 0 20 H 20" class="bp-minor" />
      </pattern>
      <pattern
        id="{id}-major"
        width="80"
        height="80"
        patternUnits="userSpaceOnUse"
        x={plan.field.x}
        y={plan.field.y}
      >
        <path d="M 80 0 V 80 M 0 80 H 80" class="bp-major" />
      </pattern>
      <pattern
        id="{id}-hatch"
        width="6"
        height="6"
        patternUnits="userSpaceOnUse"
        patternTransform="rotate(45)"
      >
        <path d="M 0 0 V 6" class="bp-hatch" />
      </pattern>
      <pattern
        id="{id}-accent"
        width="5"
        height="5"
        patternUnits="userSpaceOnUse"
        patternTransform="rotate(-45)"
      >
        <path d="M 0 0 V 5" class="bp-hatch is-accent" />
      </pattern>
      <pattern
        id="{id}-dots"
        width="5"
        height="5"
        patternUnits="userSpaceOnUse"
      >
        <circle cx="2.5" cy="2.5" r="0.9" class="bp-dot" />
      </pattern>
      <pattern
        id="{id}-grid"
        width="8"
        height="8"
        patternUnits="userSpaceOnUse"
      >
        <path d="M 8 0 V 8 M 0 8 H 8" class="bp-hatch" />
      </pattern>
      <radialGradient id="{id}-glow" cx="50%" cy="50%" r="62%">
        <stop offset="0.45" stop-color="#fff" />
        <stop offset="1" stop-color="#fff" stop-opacity="0" />
      </radialGradient>
      <mask id="{id}-fade" maskContentUnits="userSpaceOnUse">
        <rect
          x={plan.field.x}
          y={plan.field.y}
          width={plan.field.w}
          height={plan.field.h}
          fill="url(#{id}-glow)"
        />
      </mask>
      <marker
        id="{id}-arrow"
        viewBox="0 0 9 9"
        refX="8"
        refY="4.5"
        markerWidth="9"
        markerHeight="9"
        markerUnits="userSpaceOnUse"
        orient="auto-start-reverse"
      >
        <path d="M 1 1.5 L 8 4.5 L 1 7.5" class="bp-arrow" />
      </marker>
    </defs>

    <!-- Graph paper under the drawing, fading out toward its edges. -->
    <g class="bp-paper" mask="url(#{id}-fade)">
      <rect
        x={plan.field.x}
        y={plan.field.y}
        width={plan.field.w}
        height={plan.field.h}
        fill="url(#{id}-minor)"
      />
      <rect
        x={plan.field.x}
        y={plan.field.y}
        width={plan.field.w}
        height={plan.field.h}
        fill="url(#{id}-major)"
      />
    </g>

    <!-- Marks sit under the drawing. -->
    {#each plan.marks as mark, index (mark.key)}
      <g
        class="bp-mark is-{mark.kind}"
        class:is-accent={mark.accent}
        style:--i={index}
      >
        {#if mark.kind === 'orbit'}
          <circle
            class="bp-draw"
            cx={mark.at[0]}
            cy={mark.at[1]}
            r={mark.r}
            pathLength="1"
          />
          <circle
            class="bp-satellite"
            cx={mark.at[0] + mark.r * Math.SQRT1_2}
            cy={mark.at[1] - mark.r * Math.SQRT1_2}
            r="3"
            style:transform-origin="{mark.at[0]}px {mark.at[1]}px"
          />
        {:else if mark.kind === 'target'}
          <circle cx={mark.at[0]} cy={mark.at[1]} r={mark.r / 2} />
          <path
            d="M {mark.at[0] - mark.r} {mark.at[1]} H {mark.at[0] +
              mark.r} M {mark.at[0]} {mark.at[1] - mark.r} V {mark.at[1] +
              mark.r}"
          />
        {:else if mark.kind === 'cross'}
          <path
            d="M {mark.at[0] - 5} {mark.at[1]} H {mark.at[0] + 5} M {mark
              .at[0]} {mark.at[1] - 5} V {mark.at[1] + 5}"
          />
        {:else if mark.to}
          <path
            class="bp-draw"
            d="M {mark.at[0]} {mark.at[1]} L {mark.to[0]} {mark.to[1]}"
            pathLength="1"
          />
          {#each mark.ticks as tick, step (step)}
            <path d="M {tick.at[0]} {tick.at[1] - 4} V {tick.at[1] + 4}" />
            {#if tick.label}
              <text class="bp-tick" x={tick.at[0]} y={tick.at[1] + 16}>
                {tick.label}
              </text>
            {/if}
          {/each}
        {/if}
      </g>
    {/each}

    <!-- Regions frame groups of parts. -->
    {#each plan.parts.filter((part) => part.kind === 'region') as part (part.key)}
      <g class="bp-region" class:is-accent={part.spec.accent}>
        <rect
          x={part.rect.x}
          y={part.rect.y}
          width={part.rect.w}
          height={part.rect.h}
          rx="4"
        />
        {#if part.spec.label}
          <text
            class="bp-region-label bp-halo"
            x={part.rect.x + 10}
            y={part.rect.y + 4}
            aria-hidden="true"
          >
            {part.spec.label}
          </text>
          <text
            class="bp-region-label"
            x={part.rect.x + 10}
            y={part.rect.y + 4}
          >
            {part.spec.label}
          </text>
        {/if}
      </g>
    {/each}

    {#each plan.wires.filter((link) => !link.under) as link, index (link.key)}
      {@render wire(link, index)}
    {/each}

    {#each plan.parts.filter((part) => part.kind !== 'region') as part, index (part.key)}
      {@const spot = place(part)}
      {#each plan.wires.filter((link) => link.under === part.key) as link, step (link.key)}
        {@render wire(link, index + step)}
      {/each}
      <g
        class="bp-part is-{part.kind} fill-{part.fill}"
        class:is-accent={part.spec.accent}
        class:is-lit={focus === part.key}
        data-part={part.key}
        style:--i={index}
        style:--k={turn(part.key)}
      >
        {#if part.kind === 'label'}
          <text
            class="bp-lane"
            x={part.rect.x}
            y={part.rect.y + part.rect.h / 2 + 3.5}
          >
            {part.spec.label}
          </text>
        {:else}
          {#if part.plane}
            <g transform="translate(0 {part.drop})">
              <g transform={part.plane}>
                <rect
                  class="bp-slab"
                  x={part.rect.x}
                  y={part.rect.y}
                  width={part.rect.w}
                  height={part.rect.h}
                  rx="6"
                />
              </g>
            </g>
          {/if}
          <g transform={part.plane}>
            {#if part.kind === 'circle'}
              <circle
                class="bp-face"
                cx={part.rect.x + part.rect.w / 2}
                cy={part.rect.y + part.rect.h / 2}
                r={Math.min(part.rect.w, part.rect.h) / 2}
              />
              {#if fill(part)}
                <circle
                  class="bp-fill"
                  cx={part.rect.x + part.rect.w / 2}
                  cy={part.rect.y + part.rect.h / 2}
                  r={Math.min(part.rect.w, part.rect.h) / 2}
                  fill={fill(part)}
                />
              {/if}
            {:else}
              <rect
                class="bp-face"
                x={part.rect.x}
                y={part.rect.y}
                width={part.rect.w}
                height={part.rect.h}
                rx={part.plane ? 6 : 3}
              />
              {#if fill(part)}
                <rect
                  class="bp-fill"
                  x={part.rect.x}
                  y={part.rect.y}
                  width={part.rect.w}
                  height={part.rect.h}
                  rx={part.plane ? 6 : 3}
                  fill={fill(part)}
                />
              {/if}
            {/if}
            {#if part.spec.label}
              {#if part.fill !== 'solid'}
                <text
                  class="bp-label bp-halo"
                  class:is-center={part.kind === 'circle'}
                  x={spot.label[0]}
                  y={spot.label[1]}
                  aria-hidden="true"
                >
                  {part.spec.label}
                </text>
              {/if}
              <text
                class="bp-label"
                class:is-center={part.kind === 'circle'}
                x={spot.label[0]}
                y={spot.label[1]}
              >
                {part.spec.label}
              </text>
            {/if}
            {#if part.spec.note}
              {#if part.fill !== 'solid'}
                <text
                  class="bp-note bp-halo"
                  class:is-center={part.kind === 'circle'}
                  x={spot.note[0]}
                  y={spot.note[1]}
                  aria-hidden="true"
                >
                  {part.spec.note}
                </text>
              {/if}
              <text
                class="bp-note"
                class:is-center={part.kind === 'circle'}
                x={spot.note[0]}
                y={spot.note[1]}
              >
                {part.spec.note}
              </text>
            {/if}
          </g>
        {/if}
      </g>
    {/each}

    {#each plan.dims as dim, index (dim.key)}
      <g class="bp-dim" class:is-accent={dim.accent} style:--i={index}>
        {#each dim.extensions as [from, to], step (step)}
          <path
            class="bp-ext"
            d="M {from[0]} {from[1]} L {to[0]} {to[1]}"
          />
        {/each}
        <path
          class="bp-draw"
          d="M {dim.line[0][0]} {dim.line[0][1]} L {dim.line[1][0]} {dim
            .line[1][1]}"
          pathLength="1"
        />
        {#each dim.line as [x, y], step (step)}
          <path d="M {x - 4} {y + 4} L {x + 4} {y - 4}" />
        {/each}
        {#if dim.label}
          <text
            class="bp-dim-label bp-halo"
            x={dim.labelAt[0]}
            y={dim.labelAt[1]}
            transform={dim.vertical
              ? `rotate(-90 ${dim.labelAt[0]} ${dim.labelAt[1]})`
              : undefined}
            aria-hidden="true"
          >
            {dim.label}
          </text>
          <text
            class="bp-dim-label"
            x={dim.labelAt[0]}
            y={dim.labelAt[1]}
            transform={dim.vertical
              ? `rotate(-90 ${dim.labelAt[0]} ${dim.labelAt[1]})`
              : undefined}
          >
            {dim.label}
          </text>
        {/if}
      </g>
    {/each}

    {#each plan.notes as note, index (note.key)}
      <g
        class="bp-callout"
        class:is-lit={lit([note.part])}
        class:is-flip={note.flip}
        style:--i={index}
        style:--k={turn(note.part) ?? index}
      >
        <path
          class="bp-draw"
          d="M {note.target[0]} {note.target[1]} L {note.anchor[0]} {note
            .anchor[1]}"
          pathLength="1"
        />
        <circle
          class="bp-ping"
          cx={note.target[0]}
          cy={note.target[1]}
          r="2.5"
          style:transform-origin="{note.target[0]}px {note.target[1]}px"
        />
        <circle
          class="bp-pin"
          cx={note.target[0]}
          cy={note.target[1]}
          r="2.5"
        />
        {#if note.n}
          <circle
            class="bp-badge"
            cx={note.anchor[0] + (note.flip ? -9 : 9)}
            cy={note.anchor[1]}
            r="8"
          />
          <text
            class="bp-badge-n"
            x={note.anchor[0] + (note.flip ? -9 : 9)}
            y={note.anchor[1] + 3.5}
          >
            {note.n}
          </text>
        {/if}
        <text
          class="bp-callout-text bp-halo"
          x={note.anchor[0] + (note.flip ? -1 : 1) * (note.n ? 23 : 6)}
          y={note.anchor[1] + 4}
          aria-hidden="true"
        >
          {note.text}
        </text>
        <text
          class="bp-callout-text"
          x={note.anchor[0] + (note.flip ? -1 : 1) * (note.n ? 23 : 6)}
          y={note.anchor[1] + 4}
        >
          {note.text}
        </text>
      </g>
    {/each}
  </svg>
</figure>

<style>
  .p-blueprint {
    --bp-ink: var(--p-fg);
    --bp-paper: var(--p-bg);
    --bp-line: color-mix(in oklab, var(--bp-ink) 78%, var(--bp-paper));
    --bp-soft: color-mix(in oklab, var(--bp-ink) 45%, var(--bp-paper));
    --bp-minor: color-mix(in oklab, var(--bp-ink) 6%, transparent);
    --bp-major: color-mix(in oklab, var(--bp-ink) 13%, transparent);
    --bp-accent: var(--p-accent);
    --bp-ease: cubic-bezier(0.2, 0.9, 0.3, 1);
    --bp-sw: 1;

    margin: 0;
    min-width: 0;
    color: var(--bp-ink);
  }

  @container article (width < 40rem) {
    .p-blueprint {
      --bp-sw: 1.5;
    }
  }

  @container article (width < 28rem) {
    .p-blueprint {
      --bp-sw: 1.9;
    }
  }

  svg {
    display: block;
    width: 100%;
    height: auto;
    overflow: visible;
    font-family: var(--p-font-sans);
  }

  .bp-minor {
    fill: none;
    stroke: var(--bp-minor);
    stroke-width: calc(1 * var(--bp-sw));
  }

  .bp-major {
    fill: none;
    stroke: var(--bp-major);
    stroke-width: calc(1 * var(--bp-sw));
  }

  .bp-hatch {
    stroke: color-mix(in oklab, var(--bp-ink) 42%, transparent);
    stroke-width: calc(1 * var(--bp-sw));
  }

  .bp-hatch.is-accent {
    stroke: var(--bp-accent);
    stroke-width: calc(1.35 * var(--bp-sw));
  }

  .bp-dot {
    fill: color-mix(in oklab, var(--bp-ink) 55%, transparent);
  }

  .bp-arrow {
    fill: none;
    stroke: var(--bp-line);
    stroke-width: calc(1.4 * var(--bp-sw));
    stroke-linecap: round;
    stroke-linejoin: round;
  }

  .bp-mark :is(circle, path) {
    fill: none;
    stroke: var(--bp-soft);
    stroke-width: calc(1 * var(--bp-sw));
  }

  .bp-mark.is-orbit .bp-draw {
    stroke-dasharray: 0.006 0.008;
  }

  .bp-mark.is-accent :is(circle, path) {
    stroke: var(--bp-accent);
  }

  .bp-mark .bp-satellite {
    fill: var(--bp-accent);
    stroke: none;
  }

  .bp-tick {
    fill: var(--bp-soft);
    font-size: 10.5px;
    text-anchor: middle;
  }

  .bp-region rect {
    fill: none;
    stroke: var(--bp-soft);
    stroke-width: calc(1 * var(--bp-sw));
    stroke-dasharray: 5 4;
  }

  .bp-region.is-accent rect {
    stroke: var(--bp-accent);
  }

  .bp-region-label {
    fill: var(--bp-soft);
    font-size: 11px;
    font-weight: 500;
  }

  .bp-link path {
    fill: none;
    stroke: var(--bp-line);
    stroke-width: calc(1.25 * var(--bp-sw));
    transition: stroke 240ms var(--bp-ease);
  }

  .bp-link.is-dashed .bp-draw {
    stroke-dasharray: 4 3;
  }

  .bp-link .bp-pulse {
    stroke: var(--bp-accent);
    stroke-width: calc(2.5 * var(--bp-sw));
    stroke-linecap: round;
    stroke-dasharray: 0.08 0.92;
    stroke-dashoffset: 1;
    opacity: 0;
  }

  .bp-link-label {
    fill: var(--bp-soft);
    font-size: 11px;
    text-anchor: middle;
  }

  .bp-face {
    fill: var(--bp-paper);
    stroke: var(--bp-line);
    stroke-width: calc(1.25 * var(--bp-sw));
    transition:
      stroke 240ms var(--bp-ease),
      fill 240ms var(--bp-ease);
  }

  .bp-fill {
    stroke: none;
    pointer-events: none;
  }

  .bp-slab {
    fill: color-mix(in oklab, var(--bp-ink) 16%, var(--bp-paper));
    stroke: var(--bp-line);
    stroke-width: calc(1.25 * var(--bp-sw));
  }

  .fill-solid .bp-face {
    fill: var(--bp-ink);
  }

  .fill-solid :is(.bp-label, .bp-note) {
    fill: var(--bp-paper);
  }

  .bp-part.is-accent .bp-face {
    stroke: var(--bp-accent);
    stroke-width: calc(1.7 * var(--bp-sw));
  }

  .bp-part.is-accent .bp-slab {
    fill: color-mix(in oklab, var(--bp-accent) 40%, var(--bp-paper));
    stroke: var(--bp-accent);
  }

  .bp-part.is-bar .bp-face {
    rx: 2px;
  }

  .bp-label {
    fill: var(--bp-ink);
    font-size: 13.5px;
    font-weight: 600;
    letter-spacing: -0.01em;
    stroke: none;
  }

  .bp-note {
    fill: var(--bp-soft);
    font-size: 11px;
    stroke: none;
  }

  /* Two-layer halo: sits strictly behind foreground glyphs so WebKit/iOS
     Safari never strokes over the text fill. */
  .bp-halo {
    fill: var(--bp-paper);
    stroke: var(--bp-paper);
    stroke-width: 5px;
    stroke-linejoin: round;
    stroke-linecap: round;
    pointer-events: none;
    user-select: none;
  }

  .bp-region-label.bp-halo,
  .bp-link-label.bp-halo {
    stroke-width: 6px;
  }

  .bp-dim-label.bp-halo {
    stroke-width: 10px;
  }

  /* On a patterned face the words need a wider halo and firmer ink. */
  :is(.fill-hatch, .fill-dots, .fill-grid, .fill-accent)
    :is(.bp-label, .bp-note).bp-halo {
    stroke-width: 7px;
  }

  :is(.fill-hatch, .fill-dots, .fill-grid, .fill-accent)
    .bp-note:not(.bp-halo) {
    fill: var(--bp-line);
  }

  .fill-solid :is(.bp-label, .bp-note) {
    stroke: none;
  }

  .is-center {
    text-anchor: middle;
  }

  .bp-lane {
    fill: var(--bp-soft);
    font-size: 12px;
    font-weight: 500;
  }

  .bp-part {
    cursor: default;
  }

  .bp-part.is-lit .bp-face {
    stroke: var(--bp-accent);
  }

  .bp-link.is-lit .bp-draw {
    stroke: var(--bp-accent);
  }

  .has-focus .bp-part:not(.is-lit),
  .has-focus .bp-callout:not(.is-lit) {
    opacity: 0.55;
  }

  .bp-part,
  .bp-callout {
    transition: opacity 240ms var(--bp-ease);
  }

  .bp-dim path {
    fill: none;
    stroke: var(--bp-soft);
    stroke-width: calc(1 * var(--bp-sw));
  }

  .bp-dim .bp-ext {
    stroke-dasharray: 2 2;
  }

  .bp-dim.is-accent path {
    stroke: var(--bp-accent);
  }

  .bp-dim-label {
    fill: var(--bp-ink);
    font-size: 11.5px;
    text-anchor: middle;
    dominant-baseline: central;
    font-weight: 600;
    font-variant-numeric: tabular-nums;
  }

  .bp-dim.is-accent .bp-dim-label:not(.bp-halo) {
    fill: var(--bp-accent);
  }

  .bp-callout path {
    fill: none;
    stroke: var(--bp-soft);
    stroke-width: calc(1 * var(--bp-sw));
  }

  .bp-pin {
    fill: var(--bp-accent);
  }

  .bp-badge {
    fill: var(--bp-ink);
  }

  .bp-badge-n {
    fill: var(--bp-paper);
    font-size: 9.5px;
    font-weight: 600;
    text-anchor: middle;
  }

  .bp-callout-text {
    fill: var(--bp-ink);
    font-size: 12.5px;
    font-weight: 500;
  }

  .bp-callout.is-flip .bp-callout-text {
    text-anchor: end;
  }

  .bp-callout.is-lit path {
    stroke: var(--bp-accent);
  }

  /* Draw-in: armed by script, played once in view. */
  .is-armed .bp-draw {
    stroke-dashoffset: 1;
    stroke-dasharray: 1 1;
    transition: stroke-dashoffset 1100ms var(--bp-ease)
      calc(var(--i, 0) * 70ms + 150ms);
  }

  .is-armed .bp-mark.is-orbit .bp-draw {
    stroke-dasharray: 0.006 0.008;
    stroke-dashoffset: 0;
    opacity: 0;
    transition: opacity 900ms var(--bp-ease) 300ms;
  }

  .is-armed .bp-link.is-dashed .bp-draw {
    stroke-dasharray: 4 3;
    stroke-dashoffset: 0;
    opacity: 0;
    transition: opacity 600ms var(--bp-ease)
      calc(var(--i, 0) * 70ms + 300ms);
  }

  .is-armed .bp-part {
    opacity: 0;
    translate: 0 6px;
    transition:
      opacity 600ms var(--bp-ease) calc(var(--i, 0) * 60ms),
      translate 700ms var(--bp-ease) calc(var(--i, 0) * 60ms);
  }

  .is-armed.is-iso .bp-part {
    translate: 0 -18px;
  }

  .is-armed
    :is(
      .bp-callout-text,
      .bp-badge,
      .bp-badge-n,
      .bp-pin,
      .bp-dim-label,
      .bp-link-label
    ) {
    opacity: 0;
    transition: opacity 500ms var(--bp-ease)
      calc(var(--i, 0) * 80ms + 700ms);
  }

  .is-live .bp-draw {
    stroke-dashoffset: 0;
  }

  .is-live :is(.bp-mark.is-orbit .bp-draw, .bp-link.is-dashed .bp-draw) {
    opacity: 1;
  }

  /* As specific as the armed rules above, so a lifted plate lands. */
  .is-armed.is-live .bp-part,
  .is-armed.is-live.is-iso .bp-part {
    opacity: 1;
    translate: 0 0;
  }

  .has-focus.is-live .bp-part:not(.is-lit) {
    opacity: 0.55;
  }

  .is-live
    :is(
      .bp-callout-text,
      .bp-badge,
      .bp-badge-n,
      .bp-pin,
      .bp-dim-label,
      .bp-link-label
    ) {
    opacity: 1;
  }

  .is-live .bp-pulse {
    animation: bp-run 2.6s linear calc(var(--i, 0) * 420ms + 1200ms)
      infinite;
  }

  /* Idle, once drawn. */
  .bp-ping {
    fill: none;
    stroke: var(--bp-accent);
    stroke-width: 1.25;
    opacity: 0;
    transform-box: view-box;
  }

  .is-live .bp-ping {
    animation: bp-ping 7s var(--bp-ease) calc(var(--k, 0) * 450ms + 2.4s)
      infinite;
  }

  .is-live.is-iso .bp-part:not(.is-accent) .bp-face {
    animation: bp-scan 7s linear calc(var(--k, 0) * 450ms + 2.2s) infinite;
  }

  .is-live.is-iso .bp-part.is-accent .bp-fill {
    animation: bp-glow 7s linear calc(var(--k, 0) * 450ms + 2.2s) infinite;
  }

  .is-live .bp-satellite {
    transform-box: view-box;
    animation: bp-orbit 28s linear infinite;
  }

  @keyframes bp-scan {
    0%,
    100% {
      stroke: var(--bp-line);
    }

    5% {
      stroke: var(--bp-accent);
    }

    16% {
      stroke: var(--bp-line);
    }
  }

  @keyframes bp-glow {
    0%,
    100% {
      opacity: 1;
    }

    6% {
      opacity: 0.45;
    }

    18% {
      opacity: 1;
    }
  }

  @keyframes bp-ping {
    0% {
      opacity: 0.9;
      scale: 1;
    }

    14%,
    100% {
      opacity: 0;
      scale: 4.5;
    }
  }

  @keyframes bp-orbit {
    to {
      rotate: 360deg;
    }
  }

  @keyframes bp-run {
    0% {
      stroke-dashoffset: 1;
      opacity: 1;
    }

    90% {
      opacity: 1;
    }

    100% {
      stroke-dashoffset: 0.08;
      opacity: 0;
    }
  }
</style>

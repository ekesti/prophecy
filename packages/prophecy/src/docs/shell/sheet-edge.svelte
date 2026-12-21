<!--
  @component
  A torn sheet edge: a row of teeth in the sheet's colour and grain,
  outlined in the rail. `bottom` hangs under the page; `top` rises above
  the footer. The fill is `--p-edge-fill`, the sheet's own colour by
  default.
-->
<script lang="ts">
  export interface Props {
    readonly side: 'top' | 'bottom'
  }

  let { side }: Props = $props()

  const id = $props.id()

  const TOOTH = {
    top: 'M0 0 12 12 24 0v12H0z',
    bottom: 'M0 0h24L12 12z',
  } as const

  const tooth = $derived(TOOTH[side])
  // The same tooth as a mask, so the grain covers only the teeth.
  const mask = $derived(
    `url("data:image/svg+xml,${encodeURIComponent(
      `<svg xmlns='http://www.w3.org/2000/svg' width='24' height='12'><path d='${tooth}'/></svg>`,
    )}")`,
  )
</script>

<div class="p-sheet-edge" aria-hidden="true" style:--p-edge-mask={mask}>
  <svg focusable="false">
    <defs>
      <pattern
        id="{id}-fill"
        width="24"
        height="12"
        patternUnits="userSpaceOnUse"
      >
        <path class="p-edge-fill" d={tooth} />
      </pattern>
    </defs>
    <rect width="100%" height="100%" fill="url(#{id}-fill)" />
  </svg>
  <svg class="p-edge-outline" focusable="false">
    <defs>
      <pattern
        id="{id}-line"
        width="24"
        height="12"
        patternUnits="userSpaceOnUse"
      >
        <path class="p-edge-line" d="M0 0 12 12 24 0" />
      </pattern>
    </defs>
    <rect width="100%" height="100%" fill="url(#{id}-line)" />
  </svg>
</div>

<style>
  .p-sheet-edge {
    position: relative;
    display: block;
    width: 100%;
    height: 12px;
    flex: none;
    pointer-events: none;
  }

  svg {
    position: absolute;
    inset: 0;
    display: block;
    width: 100%;
    height: 100%;
  }

  .p-sheet-edge::before {
    content: '';
    position: absolute;
    inset: 0;
    z-index: 1;
    opacity: var(--p-grain-sheet);
    background-image: var(--p-grain);
    background-size: var(--p-grain-size);
    mask: var(--p-edge-mask) left top / 24px 12px repeat-x;
  }

  .p-edge-outline {
    z-index: 2;
  }

  .p-edge-fill {
    fill: var(--p-edge-fill, var(--p-bg));
  }

  .p-edge-line {
    fill: none;
    stroke: var(--p-edge-line, var(--p-rail));
    stroke-linecap: square;
    stroke-linejoin: bevel;
    stroke-width: 1.5;
  }
</style>

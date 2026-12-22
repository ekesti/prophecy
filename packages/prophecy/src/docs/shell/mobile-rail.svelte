<!--
  @component
  Always-on floating mobile control rail (`< 40rem`) centered at the bottom
  of the viewport. Morphs smoothly in width and ResizeObserver-measured height
  when an expandable panel opens or switches.
-->
<script lang="ts">
  import type { Snippet } from 'svelte'

  export interface Props {
    readonly cells: number
    readonly label: string
    expanded?: boolean
    readonly children?: Snippet<[() => void, string]>
    readonly panel?: Snippet<[() => void]>
  }

  let {
    cells,
    label,
    expanded = $bindable(false),
    children,
    panel,
  }: Props = $props()

  const uid = $props.id()
  const panelId = `${uid}-mobile-rail-panel`
  let panelHeight = $state(0)
  let railEl = $state<HTMLDivElement | undefined>(undefined)

  const hasPanel = $derived(panel !== undefined)

  function close_panel(): void {
    expanded = false
  }

  function toggle_panel(): void {
    expanded = !expanded
  }

  function measure_panel(node: HTMLElement): () => void {
    const sync = (): void => {
      const next = Math.ceil(node.getBoundingClientRect().height)

      if (panelHeight !== next) panelHeight = next
    }
    const observer = new ResizeObserver(sync)

    observer.observe(node)
    sync()
    return () => observer.disconnect()
  }

  $effect(() => {
    if (!expanded) return

    const on_pointer_down = (event: PointerEvent): void => {
      if (event.target instanceof Node && !railEl?.contains(event.target)) {
        close_panel()
      }
    }
    const on_key_down = (event: KeyboardEvent): void => {
      if (event.key !== 'Escape') return
      event.preventDefault()
      close_panel()
    }

    window.addEventListener('pointerdown', on_pointer_down)
    window.addEventListener('keydown', on_key_down)
    return () => {
      window.removeEventListener('pointerdown', on_pointer_down)
      window.removeEventListener('keydown', on_key_down)
    }
  })
</script>

<div
  bind:this={railEl}
  class="p-mobile-rail"
  role="region"
  aria-label={label}
  data-expanded={expanded}
  style:--p-rail-cells={cells}
  style:--p-rail-panel-height={`${panelHeight}px`}
>
  <div class="p-mrail-shell">
    {#if hasPanel}
      <section
        id={panelId}
        class="p-mrail-panel"
        aria-hidden={!expanded}
        inert={!expanded}
      >
        <div {@attach measure_panel} class="p-mrail-panel-content">
          {@render panel?.(close_panel)}
        </div>
      </section>
    {/if}

    <div class="p-mrail-cells">
      {@render children?.(toggle_panel, panelId)}
    </div>
  </div>
</div>

<style>
  .p-mobile-rail {
    display: none;
  }

  @media (width < 40rem) {
    .p-mobile-rail {
      --p-rail-size: 2.75rem;
      --p-rail-expanded-width: min(
        calc(
          100vw - max(var(--p-gutter), env(safe-area-inset-left)) -
            max(var(--p-gutter), env(safe-area-inset-right))
        ),
        34rem
      );
      --p-rail-compact-width: min(
        calc(var(--p-rail-size) * var(--p-rail-cells)),
        var(--p-rail-expanded-width)
      );
      --p-rail-expand-dur: 520ms;
      --p-rail-micro: 128ms;
      --p-rail-short: 224ms;
      --p-rail-ease-out: cubic-bezier(0.16, 1, 0.3, 1);
      --p-rail-expand-ease: cubic-bezier(0.22, 1.28, 0.36, 1);
      position: fixed;
      left: 50%;
      bottom: var(
        --p-mobile-rail-bottom,
        max(1.25rem, env(safe-area-inset-bottom))
      );
      z-index: 60;
      display: block;
      width: var(--p-rail-compact-width);
      transform: translateX(-50%);
      transition:
        bottom 320ms var(--p-rail-ease-out),
        width var(--p-rail-expand-dur) var(--p-rail-expand-ease);
    }

    .p-mrail-shell {
      position: relative;
      isolation: isolate;
      display: flex;
      flex-direction: column;
      height: var(--p-rail-size);
      overflow: clip;
      border: 1px solid var(--p-border-strong);
      border-radius: 0.25rem;
      background-color: var(--p-surface);
      color: var(--p-fg);
      transition: height var(--p-rail-expand-dur) var(--p-rail-expand-ease);
    }

    .p-mrail-shell::before {
      content: '';
      position: absolute;
      inset: 0;
      z-index: -1;
      opacity: var(--p-grain-sheet);
      background-image: var(--p-grain);
      background-size: var(--p-grain-size);
      pointer-events: none;
    }

    .p-mrail-cells {
      position: relative;
      display: flex;
      min-width: 0;
      height: var(--p-rail-size);
      flex: none;
      align-items: stretch;
    }

    .p-mrail-cells > :global([data-rail-cell]) {
      position: relative;
      display: grid;
      min-width: 0;
      height: 100%;
      flex: 1 1 0;
      overflow: clip;
      place-items: center;
      transition:
        flex-grow var(--p-rail-expand-dur) var(--p-rail-expand-ease),
        opacity var(--p-rail-short) var(--p-rail-ease-out);
    }

    .p-mrail-cells > :global([data-rail-cell] + [data-rail-cell])::before {
      content: '';
      position: absolute;
      top: 50%;
      left: 0;
      z-index: 1;
      width: 1px;
      height: 1.25rem;
      pointer-events: none;
      background-color: var(--p-border-strong);
      transform: translateY(-50%);
      transition: opacity var(--p-rail-micro) var(--p-rail-ease-out);
    }

    .p-mrail-cells > :global([data-rail-cell][data-rail-hidden='true']) {
      flex-grow: 0;
      flex-shrink: 0;
      opacity: 0;
      pointer-events: none;
    }

    .p-mrail-cells
      > :global([data-rail-cell][data-rail-hidden='true'])::before {
      opacity: 0;
    }

    .p-mrail-panel {
      box-sizing: border-box;
      height: 0;
      min-height: 0;
      overflow: hidden;
      flex: none;
      border-bottom: 0 solid var(--p-border-strong);
      opacity: 0;
      transition:
        height var(--p-rail-expand-dur) var(--p-rail-expand-ease),
        border-color var(--p-rail-micro) var(--p-rail-ease-out),
        opacity var(--p-rail-short) var(--p-rail-ease-out);
    }

    .p-mrail-panel-content {
      min-height: 0;
      padding: 0.875rem;
      transform: translateY(0.5rem);
      transition: transform var(--p-rail-expand-dur)
        var(--p-rail-expand-ease);
    }

    .p-mobile-rail[data-expanded='true'] {
      width: var(--p-rail-expanded-width);
    }

    .p-mobile-rail[data-expanded='true'] .p-mrail-shell {
      height: calc(var(--p-rail-size) + var(--p-rail-panel-height) + 1px);
    }

    .p-mobile-rail[data-expanded='true'] .p-mrail-panel {
      height: calc(var(--p-rail-panel-height) + 1px);
      border-bottom-width: 1px;
      opacity: 1;
    }

    .p-mobile-rail[data-expanded='true'] .p-mrail-panel-content {
      transform: translateY(0);
    }
  }

  @media (prefers-reduced-motion: reduce) {
    .p-mobile-rail,
    .p-mrail-shell,
    .p-mrail-panel,
    .p-mrail-panel-content,
    .p-mrail-cells > :global([data-rail-cell]),
    .p-mrail-cells > :global([data-rail-cell])::before {
      transition-duration: 1ms;
    }
  }
</style>

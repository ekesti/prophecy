<!--
  @component
  Zero-layout-width global overlay scrollbar for the docs viewport.
  Keeps native window scrolling untouched while eliminating the horizontal
  space consumed by classic OS scrollbars; fades in on scroll, hover, or drag.
-->
<script lang="ts">
  const IDLE_MS = 900
  const MIN_THUMB_PX = 32

  let trackEl = $state<HTMLDivElement | undefined>(undefined)
  let visible = $state(false)
  let active = $state(false)
  let hovering = $state(false)
  let dragging = $state(false)
  let thumbHeight = $state(0)
  let thumbOffset = $state(0)

  let hideTimer: ReturnType<typeof setTimeout> | undefined
  let dragStartY = 0
  let dragStartScroll = 0
  let dragMaxScroll = 0
  let dragMaxTravel = 1

  function schedule_hide(): void {
    clearTimeout(hideTimer)
    hideTimer = setTimeout(() => {
      if (!hovering && !dragging) active = false
    }, IDLE_MS)
  }

  function measure(): void {
    if (typeof window === 'undefined' || !trackEl) return
    const { scrollHeight } = document.documentElement
    const viewport = window.innerHeight
    const maxScroll = scrollHeight - viewport

    if (maxScroll <= 1) {
      visible = false
      thumbHeight = 0
      thumbOffset = 0
      return
    }

    const trackHeight = trackEl.clientHeight
    if (trackHeight <= 0) return

    const height = Math.max(
      MIN_THUMB_PX,
      Math.round((viewport / scrollHeight) * trackHeight),
    )
    const travel = Math.max(1, trackHeight - height)
    const ratio = Math.min(1, Math.max(0, window.scrollY / maxScroll))

    visible = true
    thumbHeight = height
    thumbOffset = ratio * travel
  }

  function on_scroll(): void {
    measure()
    if (!visible) return
    active = true
    schedule_hide()
  }

  function on_thumb_pointer_down(event: PointerEvent): void {
    if (event.button !== 0 || !trackEl) return
    event.preventDefault()
    const doc = document.documentElement
    dragMaxScroll = Math.max(0, doc.scrollHeight - window.innerHeight)
    dragMaxTravel = Math.max(1, trackEl.clientHeight - thumbHeight)
    dragStartY = event.clientY
    dragStartScroll = window.scrollY
    dragging = true
    active = true
    clearTimeout(hideTimer)
    ;(event.currentTarget as HTMLElement).setPointerCapture(event.pointerId)
  }

  function on_thumb_pointer_move(event: PointerEvent): void {
    if (!dragging || dragMaxScroll <= 0) return
    const deltaY = event.clientY - dragStartY
    const nextScroll =
      dragStartScroll + (deltaY / dragMaxTravel) * dragMaxScroll
    window.scrollTo({ top: nextScroll, behavior: 'instant' })
  }

  function on_thumb_pointer_up(): void {
    if (!dragging) return
    dragging = false
    schedule_hide()
  }

  $effect(() => {
    if (typeof window === 'undefined') return
    measure()
    const observer = new ResizeObserver(measure)
    observer.observe(document.documentElement)
    observer.observe(document.body)
    window.addEventListener('scroll', on_scroll, { passive: true })
    window.addEventListener('resize', measure, { passive: true })
    return () => {
      clearTimeout(hideTimer)
      observer.disconnect()
      window.removeEventListener('scroll', on_scroll)
      window.removeEventListener('resize', measure)
    }
  })
</script>

<div
  bind:this={trackEl}
  class="p-page-scrollbar"
  class:is-visible={visible && (active || hovering || dragging)}
  class:is-dragging={dragging}
  aria-hidden="true"
  onpointerenter={() => {
    hovering = true
    clearTimeout(hideTimer)
  }}
  onpointerleave={() => {
    hovering = false
    if (!dragging) schedule_hide()
  }}
>
  {#if visible}
    <div
      class="p-page-scrollbar-thumb"
      role="presentation"
      style:height={`${thumbHeight}px`}
      style:transform={`translate3d(0, ${thumbOffset}px, 0)`}
      onpointerdown={on_thumb_pointer_down}
      onpointermove={on_thumb_pointer_move}
      onpointerup={on_thumb_pointer_up}
      onpointercancel={on_thumb_pointer_up}
    ></div>
  {/if}
</div>

<style>
  .p-page-scrollbar {
    position: fixed;
    top: calc(var(--p-top-offset, var(--p-header-h)) + 4px);
    right: 3px;
    bottom: 4px;
    z-index: 45;
    width: 10px;
    pointer-events: none;
    opacity: 0;
    transition: opacity var(--p-dur-slow) var(--p-ease);
  }

  .p-page-scrollbar.is-visible {
    opacity: 1;
  }

  .p-page-scrollbar-thumb {
    width: 6px;
    margin-left: auto;
    border-radius: 999px;
    background: color-mix(in oklab, var(--p-fg) 26%, transparent);
    pointer-events: auto;
    cursor: default;
    transition:
      width var(--p-dur) var(--p-ease),
      background-color var(--p-dur) var(--p-ease);
  }

  .p-page-scrollbar:hover .p-page-scrollbar-thumb,
  .p-page-scrollbar.is-dragging .p-page-scrollbar-thumb {
    width: 8px;
    background: color-mix(in oklab, var(--p-fg) 42%, transparent);
  }

  @media (pointer: coarse), (pointer: none), (forced-colors: active) {
    .p-page-scrollbar {
      display: none;
    }
  }
</style>

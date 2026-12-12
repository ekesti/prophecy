<script lang="ts">
  import '@fontsource-variable/archivo/standard.css'
  import './showcase.css'
  import { onNavigate } from '$app/navigation'
  import { page } from '$app/state'

  import { DEFAULT_CANVAS } from '#lib/aperture/around/pieces.ts'
  import {
    Aperture,
    FRAMES,
    frame_of,
    project,
  } from '#lib/aperture/index.ts'

  import type { LayoutProps } from './$types'

  let { children }: LayoutProps = $props()

  let aperture = $state<ReturnType<typeof Aperture>>()
  const frame = $derived(frame_of(page.url) ?? FRAMES[0])
  const title = $derived(
    frame === FRAMES[0] ? 'Ekesti' : `${frame.name} · Ekesti`,
  )

  onNavigate((navigation) => {
    project(navigation, aperture?.gate)
  })
</script>

<svelte:head><title>{title}</title></svelte:head>

<Aperture
  bind:this={aperture}
  {frame}
  frames={FRAMES}
  canvas={DEFAULT_CANVAS}
>
  {@render children()}
</Aperture>

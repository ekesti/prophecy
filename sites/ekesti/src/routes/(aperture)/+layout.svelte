<script lang="ts">
  import '@fontsource-variable/archivo/standard.css'
  import './showcase.css'
  import { onNavigate } from '$app/navigation'
  import { page } from '$app/state'

  import {
    Aperture,
    type Frame,
    frame_of,
    project,
  } from '#lib/aperture/index.ts'
  import Ecology from '#lib/ecology/ecology.svelte'
  import { provide_observations } from '#lib/ecology/observer.ts'

  import type { LayoutProps } from './$types'

  let { data, children }: LayoutProps = $props()

  provide_observations(() => data.observations)

  let aperture = $state<ReturnType<typeof Aperture>>()
  const frames: readonly Frame[] = $derived(
    data.frames.map((item) => ({ ...item, still: Ecology })),
  )
  const frame = $derived(frame_of(frames, page.url) ?? frames[0])
  const title = $derived(
    frame.section === ''
      ? data.site_title
      : `${frame.name} · ${data.site_title}`,
  )

  onNavigate((navigation) => project(frames, navigation, aperture?.gate))
</script>

<svelte:head><title>{title}</title></svelte:head>

<Aperture bind:this={aperture} {frame} {frames} leaders={data.leaders}>
  {@render children()}
</Aperture>

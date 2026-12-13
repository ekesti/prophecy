<script lang="ts">
  import { Areas, frame_in } from '#lib/aperture/index.ts'
  import Ecology from '#lib/ecology/ecology.svelte'

  import type { PageProps } from './$types'
  import { home_canvas } from './canvas.ts'
  import Discovery from './discovery.svelte'
  import Slogan from './slogan.svelte'

  let { data }: PageProps = $props()

  const current = $derived(frame_in(data.frames, ''))
  const canvas = $derived(home_canvas(data.home, data.stars, data.members))
</script>

<Areas section="" {canvas}>
  {#snippet k({ active, back, open, zoom })}
    <Slogan slogans={data.home.slogans} />
    <Discovery
      copy={data.home.discovery}
      {active}
      canvas={back && !open}
      {zoom}
    />
  {/snippet}
  <Ecology frame={current} observations={data.home.observations} />
</Areas>

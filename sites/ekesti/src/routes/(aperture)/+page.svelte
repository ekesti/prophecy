<script lang="ts">
  import { Areas, frame } from '#lib/aperture/index.ts'
  import Ecology from '#lib/ecology/ecology.svelte'

  import type { PageProps } from './$types'
  import { home_canvas } from './canvas.ts'
  import Discovery from './discovery.svelte'
  import Slogan from './slogan.svelte'

  let { data }: PageProps = $props()

  const canvas = $derived(
    home_canvas({ stars: data.stars, members: data.members }),
  )
</script>

<Areas section="" {canvas}>
  {#snippet k({ active, back, open, zoom })}
    <Slogan />
    <Discovery {active} canvas={back && !open} {zoom} />
  {/snippet}
  <Ecology frame={frame('')} />
</Areas>

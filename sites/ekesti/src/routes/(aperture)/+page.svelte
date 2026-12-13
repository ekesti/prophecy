<script lang="ts">
  import { Areas, frame } from '#lib/aperture/index.ts'
  import Ecology from '#lib/ecology/ecology.svelte'

  import Discovery from './discovery.svelte'
  import Slogan from './slogan.svelte'
</script>

<Areas section="">
  {#snippet k({ active, back, open, zoom })}
    <Slogan />
    <Discovery {active} canvas={back && !open} {zoom} />
  {/snippet}
  <Ecology frame={frame('')} />
</Areas>

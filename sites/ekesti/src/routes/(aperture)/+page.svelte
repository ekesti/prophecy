<script lang="ts">
  import { Areas } from '#lib/aperture/index.ts'

  import Discovery from './discovery.svelte'
  import Slogan from './slogan.svelte'
</script>

<Areas section="">
  {#snippet k({ active, zoom })}
    <Slogan />
    <Discovery {active} {zoom} />
  {/snippet}
</Areas>

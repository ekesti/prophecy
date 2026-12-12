<script lang="ts">
  import { Areas } from '#lib/aperture/index.ts'

  import Slogan from './slogan.svelte'
</script>

<Areas section="">
  {#snippet k()}
    <Slogan />
  {/snippet}
</Areas>

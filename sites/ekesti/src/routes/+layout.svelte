<script lang="ts">
  import type { LayoutProps } from './$types'

  let { children }: LayoutProps = $props()
</script>

<svelte:head>
  <title>Prophecy</title>
</svelte:head>

{@render children()}

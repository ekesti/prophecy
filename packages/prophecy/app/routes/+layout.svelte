<script lang="ts">
  import type { SeoIcon } from '@ekesti/prophecy'
  import type { Snippet } from 'svelte'

  interface Props {
    data: {
      readonly locale: string
      readonly icons?: readonly SeoIcon[]
    }
    children: Snippet
  }

  let { data, children }: Props = $props()

  $effect(() => {
    document.documentElement.lang = data.locale
  })
</script>

<svelte:head>
  {#if data.icons?.length}
    {#each data.icons as icon (`${icon.href}:${icon.media ?? ''}`)}
      <link
        rel="icon"
        href={icon.href}
        media={icon.media}
        type={icon.type}
      />
    {/each}
  {/if}
</svelte:head>

{#key data.locale}
  {@render children()}
{/key}

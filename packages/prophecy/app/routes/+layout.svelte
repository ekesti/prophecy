<script lang="ts">
  import type { Snippet } from 'svelte'

  interface Props {
    data: { readonly locale: string }
    children: Snippet
  }

  let { data, children }: Props = $props()

  $effect(() => {
    document.documentElement.lang = data.locale
  })
</script>

{#key data.locale}
  {@render children()}
{/key}

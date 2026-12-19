<!--
  @component
  The page for `layout = "landing"`: no sidebar, no table of contents,
  just the page's own sections (`::hero`, `::chapter`, `::blueprint`,
  `::shot`, `::directory`) one after another, inside the site's frame.
-->
<script lang="ts">
  import '#src/docs/styles/prose.css'
  import type { Snippet } from 'svelte'

  import PageScrollbar from './page-scrollbar.svelte'

  interface Props {
    readonly children?: Snippet
  }

  let { children }: Props = $props()
</script>

<main id="p-main-content" class="p-landing" tabindex="-1">
  {@render children?.()}
</main>

<PageScrollbar />

<style>
  .p-landing {
    container: article / inline-size;
    width: 100%;
    min-height: 100dvh;
    padding: var(--p-header-h) clamp(1.5rem, 4vw, 3.5rem)
      clamp(4rem, 8vw, 6.5rem);
  }

  .p-landing :global(> .comark-content) {
    display: flex;
    flex-direction: column;
    gap: clamp(5rem, 10vw, 8.5rem);
  }

  .p-landing :global(.comark-content > *) {
    margin-block: 0;
  }
</style>

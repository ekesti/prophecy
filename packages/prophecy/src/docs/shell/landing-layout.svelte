<!--
  @component
  The page for `layout = "landing"`: no sidebar, no table of contents,
  just the page's own sections (`::hero`, `::chapter`, `::blueprint`,
  `::shot`, `::directory`) one after another, inside the site's frame.
-->
<script lang="ts">
  import '#src/docs/styles/prose.css'
  import type { Snippet } from 'svelte'

  import type { ProphecySlots } from '#src/plugin.ts'

  import { resolveSlotComponent } from './helpers.ts'
  import PageScrollbar from './page-scrollbar.svelte'

  interface Props {
    readonly slots?: ProphecySlots
    readonly children?: Snippet
  }

  let { slots, children }: Props = $props()

  const DocBeforeSlot = $derived(resolveSlotComponent(slots, 'docBefore'))
  const DocAfterSlot = $derived(resolveSlotComponent(slots, 'docAfter'))
</script>

<main id="p-main-content" class="p-landing" tabindex="-1">
  {#if DocBeforeSlot}
    <div class="p-doc-slot">
      <DocBeforeSlot />
    </div>
  {/if}
  {@render children?.()}
  {#if DocAfterSlot}
    <div class="p-doc-slot">
      <DocAfterSlot />
    </div>
  {/if}
</main>

<PageScrollbar />

<style>
  .p-landing {
    container: article / inline-size;
    width: 100%;
    min-height: calc(100dvh - var(--p-top-offset, var(--p-header-h)));
    padding: 0 clamp(1.5rem, 4vw, 3.5rem) clamp(4rem, 8vw, 6.5rem);
  }

  .p-landing :global(> .comark-content) {
    display: flex;
    flex-direction: column;
    gap: clamp(5rem, 10vw, 8.5rem);
  }

  .p-landing :global(.comark-content > *) {
    margin-block: 0;
  }

  @media (width < 1024px) {
    .p-landing {
      padding-inline: var(--p-gutter);
    }
  }
</style>

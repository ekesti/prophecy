<!--
  @component
  Standalone full-width sheet for `layout = "page"`: no docs sidebar, no
  table of contents rail, and no poster-sized landing hero gaps. Ideal for
  wide editorial pages, benchmarks, showcases, changelogs, or custom prose.
-->
<script lang="ts">
  import '#src/docs/styles/prose.css'
  import { setContext } from 'svelte'
  import type { Snippet } from 'svelte'

  import type { ProphecySlots } from '#src/plugin'

  import { resolveSlotComponent } from './helpers'
  import PageScrollbar from './page-scrollbar.svelte'

  const IMAGE_ZOOM_KEY = Symbol.for('prophecy:image-zoom')

  export interface Props {
    readonly imageZoom?: boolean
    readonly slots?: ProphecySlots
    readonly children?: Snippet
  }

  let { imageZoom = true, slots, children }: Props = $props()

  setContext(IMAGE_ZOOM_KEY, () => imageZoom)

  const DocBeforeSlot = $derived(resolveSlotComponent(slots, 'docBefore'))
  const DocAfterSlot = $derived(resolveSlotComponent(slots, 'docAfter'))
</script>

<main
  id="p-main-content"
  class="p-page"
  data-image-zoom={imageZoom === false ? 'off' : undefined}
  tabindex="-1"
>
  <article class="p-page-article p-prose">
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
  </article>
</main>

<PageScrollbar />

<style>
  .p-page {
    container: article / inline-size;
    width: 100%;
    min-height: calc(100dvh - var(--p-top-offset, var(--p-header-h)));
    padding: clamp(1.75rem, 3vw, 2.5rem) clamp(1.25rem, 3vw, 2.5rem)
      clamp(3rem, 5vw, 4.5rem);
  }

  .p-page-article {
    width: 100%;
    max-width: none;
    min-width: 0;
  }

  .p-page-article :global(> .comark-content) {
    display: flex;
    flex-direction: column;
    gap: 1.25rem;
  }

  .p-page-article :global(.comark-content > *) {
    margin-block: 0;
  }

  .p-page-article :global(.comark-content > h1) {
    margin: 0;
    font-size: clamp(1.75rem, 2.6vw, 2.125rem);
    font-weight: 680;
    line-height: 1.15;
    letter-spacing: -0.03em;
  }

  .p-page-article :global(.comark-content > h2) {
    margin: 1.5rem 0 0;
    padding-top: 1.25rem;
    border-top: 1px solid var(--p-border);
    font-size: 1.25rem;
    font-weight: 650;
    line-height: 1.25;
    letter-spacing: -0.02em;
    scroll-margin-top: calc(var(--p-top-offset, var(--p-header-h)) + 1rem);
  }

  .p-page-article :global(.comark-content > :is(p, ul, ol)) {
    max-width: 60rem;
    line-height: 1.65;
  }

  .p-page-article :global(.comark-content > h1 + p) {
    margin-top: -0.625rem;
    color: var(--p-fg-muted);
    font-size: 1.03125rem;
  }

  .p-page-article :global(.comark-content > h2 + p) {
    margin-top: -0.625rem;
    color: var(--p-fg-muted);
  }

  @media (width < 1024px) {
    .p-page {
      padding-inline: var(--p-gutter);
    }
  }
</style>

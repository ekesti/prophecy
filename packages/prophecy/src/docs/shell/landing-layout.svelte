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
    min-height: calc(100dvh - var(--p-header-h));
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

  /* Wide editorial / data pages without `::hero` use tight, dense spacing
     instead of poster-sized chapter gaps. */
  .p-landing:not(:has(> .comark-content > .p-hero)) {
    padding: clamp(1.75rem, 3vw, 2.5rem) clamp(1.25rem, 3vw, 2.5rem)
      clamp(3rem, 5vw, 4.5rem);
  }

  .p-landing:not(:has(> .comark-content > .p-hero))
    :global(> .comark-content) {
    gap: 1.25rem;
  }

  .p-landing:not(:has(> .comark-content > .p-hero))
    :global(.comark-content > h1) {
    margin: 0;
    color: var(--p-fg);
    font-family: var(--p-font-display);
    font-size: clamp(1.75rem, 2.6vw, 2.125rem);
    font-weight: 680;
    line-height: 1.15;
    letter-spacing: -0.03em;
  }

  .p-landing:not(:has(> .comark-content > .p-hero))
    :global(.comark-content > h2) {
    margin: 1.5rem 0 0;
    padding-top: 1.25rem;
    border-top: 1px solid var(--p-border);
    color: var(--p-fg);
    font-family: var(--p-font-display);
    font-size: 1.25rem;
    font-weight: 650;
    line-height: 1.25;
    letter-spacing: -0.02em;
    scroll-margin-top: calc(var(--p-header-h) + 1rem);
  }

  .p-landing:not(:has(> .comark-content > .p-hero))
    :global(.comark-content > :is(p, ul, ol)) {
    max-width: 60rem;
    color: var(--p-body);
    font-size: var(--p-text-sm);
    line-height: 1.62;
  }

  .p-landing:not(:has(> .comark-content > .p-hero))
    :global(.comark-content > h1 + p) {
    margin-top: -0.625rem;
    color: var(--p-fg-muted);
    font-size: 0.96875rem;
  }

  .p-landing:not(:has(> .comark-content > .p-hero))
    :global(.comark-content > h2 + p) {
    margin-top: -0.625rem;
    color: var(--p-fg-muted);
  }

  .p-landing:not(:has(> .comark-content > .p-hero))
    :global(.comark-content > ul) {
    padding-left: 1.25rem;
    list-style-type: square;
  }

  .p-landing:not(:has(> .comark-content > .p-hero))
    :global(.comark-content > ul > li) {
    margin: 0.35rem 0;
    padding-left: 0.2rem;
  }

  .p-landing:not(:has(> .comark-content > .p-hero))
    :global(.comark-content > ul > li::marker) {
    color: var(--p-accent);
  }

  .p-landing:not(:has(> .comark-content > .p-hero))
    :global(.comark-content > :is(p, ul, ol) strong) {
    color: var(--p-fg);
    font-weight: 620;
  }

  .p-landing:not(:has(> .comark-content > .p-hero))
    :global(.comark-content > :is(p, ul, ol) code) {
    padding: 0.08em 0.3em;
    border-radius: var(--p-radius-xs);
    background: var(--p-surface);
    box-shadow: inset 0 0 0 1px var(--p-border);
    color: var(--p-fg);
    font-family: var(--p-font-mono);
    font-size: 0.85em;
  }

  .p-landing:not(:has(> .comark-content > .p-hero))
    :global(.comark-content > :is(p, ul, ol) a) {
    color: var(--p-fg);
    text-decoration: underline;
    text-decoration-color: color-mix(
      in oklab,
      var(--p-accent) 45%,
      transparent
    );
    text-underline-offset: 0.2em;
  }

  .p-landing:not(:has(> .comark-content > .p-hero))
    :global(.comark-content > :is(p, ul, ol) a:hover) {
    color: var(--p-accent);
    text-decoration-color: var(--p-accent);
  }

  @media (width < 1024px) {
    .p-landing {
      padding-inline: var(--p-gutter);
    }

    .p-landing:not(:has(> .comark-content > .p-hero)) {
      padding-inline: var(--p-gutter);
    }
  }
</style>

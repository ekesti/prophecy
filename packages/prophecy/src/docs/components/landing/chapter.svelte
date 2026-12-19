<!--
  @component
  `::chapter` — one part of a landing page. Its `title` and a one-line
  `lead` sit side by side above the body, which takes the full width:
  usually a `::blueprint`, or a code sample beside a `::shot` with
  `columns = 2`. Chapters follow one another on the open page, with no
  rule between them.
-->
<script lang="ts">
  import type { Snippet } from 'svelte'

  interface Props {
    readonly id?: string
    readonly title?: string
    readonly lead?: string
    readonly columns?: number
    readonly class?: string
    readonly children?: Snippet
  }

  let {
    id,
    title,
    lead,
    columns = 1,
    class: className = '',
    children,
  }: Props = $props()
</script>

<section {id} class="p-chapter {className}">
  {#if title || lead}
    <header class="p-chapter-head">
      {#if title}
        <h2 class="p-chapter-title">{title}</h2>
      {/if}
      {#if lead}
        <p class="p-chapter-lead">{lead}</p>
      {/if}
    </header>
  {/if}
  {#if children}
    <div class="p-chapter-body" style:--columns={columns}>
      {@render children()}
    </div>
  {/if}
</section>

<style>
  .p-chapter {
    counter-reset: p-feature;
    display: flex;
    flex-direction: column;
    gap: clamp(1.5rem, 3vw, 2.5rem);
    min-width: 0;
  }

  .p-chapter-head {
    display: grid;
    grid-template-columns: minmax(0, 7fr) minmax(0, 5fr);
    align-items: end;
    gap: 1rem clamp(2rem, 5vw, 4.5rem);
  }

  .p-chapter-title {
    margin: 0;
    color: var(--p-fg);
    font-family: var(--p-font-display);
    font-size: clamp(2rem, 3.6vw, 3rem);
    font-weight: 700;
    line-height: 1.02;
    letter-spacing: -0.045em;
    white-space: pre-line;
    text-wrap: balance;
  }

  .p-chapter-lead {
    max-width: 28rem;
    margin: 0;
    color: var(--p-fg-muted);
    font-size: var(--p-text-base);
    line-height: 1.55;
    text-wrap: pretty;
  }

  .p-chapter-body {
    display: grid;
    grid-template-columns: repeat(var(--columns, 1), minmax(0, 1fr));
    align-items: start;
    gap: clamp(1rem, 2vw, 1.5rem);
    min-width: 0;
  }

  .p-chapter-body :global(> *) {
    margin-block: 0;
    min-width: 0;
  }

  .p-chapter-body
    :global(
      > :is(
        .p-feature,
        .p-directory,
        .p-blueprint,
        .p-benchmark,
        .p-benchmark-table,
        .p-benchmark-meta
      )
    ) {
    grid-column: 1 / -1;
  }

  .p-chapter-body :global(> :is(p, ul, ol)) {
    max-width: 52rem;
    color: var(--p-body);
    font-size: var(--p-text-sm);
    line-height: 1.68;
  }

  .p-chapter-body :global(> ul) {
    padding-left: 1.25rem;
    list-style-type: square;
  }

  .p-chapter-body :global(> ul > li) {
    margin: 0.4rem 0;
    padding-left: 0.2rem;
  }

  .p-chapter-body :global(> ul > li::marker) {
    color: var(--p-accent);
  }

  .p-chapter-body :global(> :is(p, ul, ol) strong) {
    color: var(--p-fg);
    font-weight: 620;
  }

  .p-chapter-body :global(> :is(p, ul, ol) code) {
    padding: 0.08em 0.3em;
    border-radius: var(--p-radius-xs);
    background: var(--p-surface);
    box-shadow: inset 0 0 0 1px var(--p-border);
    color: var(--p-fg);
    font-family: var(--p-font-mono);
    font-size: 0.85em;
  }

  .p-chapter-body :global(> :is(p, ul, ol) a) {
    color: var(--p-fg);
    text-decoration: underline;
    text-decoration-color: color-mix(
      in oklab,
      var(--p-accent) 45%,
      transparent
    );
    text-underline-offset: 0.2em;
  }

  .p-chapter-body :global(> :is(p, ul, ol) a:hover) {
    color: var(--p-accent);
    text-decoration-color: var(--p-accent);
  }

  .p-chapter-body :global(> h3) {
    margin: 1rem 0 0;
    color: var(--p-fg);
    font-family: var(--p-font-display);
    font-size: 1.25rem;
    font-weight: 640;
    letter-spacing: -0.025em;
  }

  @container article (width < 56rem) {
    .p-chapter-head,
    .p-chapter-body {
      grid-template-columns: minmax(0, 1fr);
    }
  }
</style>

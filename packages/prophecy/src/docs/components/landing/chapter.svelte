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
    readonly title?: string
    readonly lead?: string
    readonly columns?: number
    readonly class?: string
    readonly children?: Snippet
  }

  let {
    title,
    lead,
    columns = 1,
    class: className = '',
    children,
  }: Props = $props()
</script>

<section class="p-chapter {className}">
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

  .p-chapter-body :global(> :is(.p-feature, .p-directory, .p-blueprint)) {
    grid-column: 1 / -1;
  }

  @container article (width < 56rem) {
    .p-chapter-head,
    .p-chapter-body {
      grid-template-columns: minmax(0, 1fr);
    }
  }
</style>

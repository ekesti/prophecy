<!--
  @component
  `::feature` — one point of a chapter: a number and `tag`, a title, a few
  lines of text and a `link`. Without a figure it is one compact cell of
  its chapter's three-column grid; with one (a `::scene` or code) it takes
  a full row, its text beside the figure, and code runs to the edges.
-->
<script lang="ts">
  import type { Snippet } from 'svelte'

  import { linkAttrs } from '#src/docs/shell/helpers'

  import Icon from '../icon.svelte'
  import type { Action } from './types'

  export interface Props {
    readonly title?: string
    readonly text?: string
    readonly tag?: string
    readonly link?: Action
    readonly class?: string
    readonly children?: Snippet
  }

  let {
    title,
    text,
    tag,
    link,
    class: className = '',
    children,
  }: Props = $props()
</script>

<article class="p-feature {className}" class:has-art={Boolean(children)}>
  <div class="p-feature-copy">
    <p class="p-feature-mark">
      <span class="p-feature-number" aria-hidden="true"></span>
      {#if tag}
        <span class="p-feature-tag">{tag}</span>
      {/if}
    </p>
    {#if title}
      <h3 class="p-feature-title">{title}</h3>
    {/if}
    {#if text}
      <p class="p-feature-text">{text}</p>
    {/if}
    {#if link}
      <a {...linkAttrs(link.to)} class="p-feature-link">
        <span>{link.label}</span>
        <Icon
          name={linkAttrs(link.to).target ? 'external' : 'arrow-right'}
          size={14}
        />
      </a>
    {/if}
  </div>
  {#if children}
    <div class="p-feature-art">
      {@render children()}
    </div>
  {/if}
</article>

<style>
  .p-feature {
    --pad: clamp(1.25rem, 2.4vw, 1.75rem);

    display: flex;
    flex-direction: column;
    min-width: 0;
    padding: var(--pad);
    overflow: hidden;
    border-radius: 8px;
    background: var(--p-surface);
    box-shadow: inset 0 0 0 1px var(--p-border);
    counter-increment: p-feature;
  }

  .p-feature.has-art {
    display: grid;
    grid-column: 1 / -1;
    grid-template-columns: minmax(0, 0.8fr) minmax(0, 1.2fr);
    align-items: center;
    gap: clamp(1.5rem, 4vw, 3rem);
  }

  .p-feature-copy {
    display: flex;
    flex-direction: column;
    align-items: flex-start;
    gap: 0.5rem;
    min-width: 0;
  }

  .p-feature-mark {
    display: flex;
    align-items: center;
    gap: 0.625rem;
    margin: 0 0 0.375rem;
    color: var(--p-fg-subtle);
    font-family: var(--p-font-mono);
    font-size: 0.75rem;
  }

  .p-feature-number::before {
    content: counter(p-feature, decimal-leading-zero);
  }

  /* Ekesti's code chip. */
  .p-feature-tag {
    padding: 0.15em 0.5em;
    border-radius: 2px;
    background: var(--p-accent-soft);
    color: var(--p-accent);
    font-family: var(--p-font-sans);
    font-size: 0.6875rem;
    font-weight: 700;
    letter-spacing: 0.05em;
    text-transform: uppercase;
  }

  .p-feature-title {
    margin: 0;
    color: var(--p-fg);
    font-family: var(--p-font-display);
    font-size: 1.125rem;
    font-weight: 650;
    line-height: 1.25;
    letter-spacing: -0.02em;
    text-wrap: balance;
  }

  .p-feature-text {
    margin: 0;
    color: var(--p-fg-muted);
    font-size: 0.9375rem;
    line-height: 1.6;
    text-wrap: pretty;
  }

  .p-feature-link {
    display: inline-flex;
    align-items: center;
    gap: 0.375rem;
    margin-top: auto;
    padding-top: 0.5rem;
    color: var(--p-accent);
    font-size: var(--p-text-sm);
    font-weight: 600;
    text-decoration: none;
  }

  .p-feature:not(.has-art) .p-feature-copy {
    flex: 1;
  }

  .p-feature-link :global(.p-icon) {
    transition: translate var(--p-dur) var(--p-ease);
  }

  .p-feature-link:hover :global(.p-icon) {
    translate: 2px 0;
  }

  .p-feature-art {
    min-width: 0;
  }

  .p-feature-art :global(> *) {
    width: 100%;
    margin-block: 0;
  }

  @container article (width < 52rem) {
    .p-feature.has-art {
      grid-template-columns: minmax(0, 1fr);
    }
  }
</style>

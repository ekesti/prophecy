<!--
  @component
  Previous / Next documentation pagination cards with hairline borders and
  6px corner register ticks matching Ekesti archival craft.
-->
<script lang="ts">
  import ArrowLeft from '@lucide/svelte/icons/arrow-left'
  import ArrowRight from '@lucide/svelte/icons/arrow-right'

  import type { DocsPageLink } from '#src/docs/nav.ts'
  import { docsStrings } from '#src/docs/strings.ts'

  interface Props {
    readonly prev?: DocsPageLink
    readonly next?: DocsPageLink
    readonly class?: string
  }

  let { prev, next, class: className = '' }: Props = $props()
</script>

{#if prev || next}
  <nav
    class="p-pagination {className}"
    aria-label="{docsStrings.page.previous()} / {docsStrings.page.next()}"
  >
    {#if prev}
      <a href={prev.href} class="p-page-card is-prev" rel="prev">
        <span class="p-page-card-dir">
          <ArrowLeft
            size={13}
            strokeWidth={2}
            class="p-page-arrow"
            aria-hidden="true"
          />
          <span>{docsStrings.page.previous()}</span>
        </span>
        {#if prev.group}
          <span class="p-page-card-group">{prev.group}</span>
        {/if}
        <span class="p-page-card-title">{prev.title}</span>
      </a>
    {:else}
      <div class="p-page-spacer" aria-hidden="true"></div>
    {/if}

    {#if next}
      <a href={next.href} class="p-page-card is-next" rel="next">
        <span class="p-page-card-dir">
          <span>{docsStrings.page.next()}</span>
          <ArrowRight
            size={13}
            strokeWidth={2}
            class="p-page-arrow"
            aria-hidden="true"
          />
        </span>
        {#if next.group}
          <span class="p-page-card-group">{next.group}</span>
        {/if}
        <span class="p-page-card-title">{next.title}</span>
      </a>
    {/if}
  </nav>
{/if}

<style>
  .p-pagination {
    display: grid;
    grid-template-columns: repeat(2, minmax(0, 1fr));
    gap: 0.875rem;
    margin-top: 1.5rem;
  }

  .p-page-card {
    position: relative;
    display: flex;
    flex-direction: column;
    gap: 0.3rem;
    padding: 0.9375rem 1.0625rem;
    border: 1px solid var(--p-border);
    border-radius: var(--p-radius-sm);
    background: var(--p-surface);
    color: var(--p-fg);
    text-decoration: none;
    transition:
      border-color var(--p-dur) var(--p-ease),
      background-color var(--p-dur) var(--p-ease);
  }

  /* 6px archival corner register ticks */
  .p-page-card::before,
  .p-page-card::after {
    content: '';
    position: absolute;
    width: 6px;
    height: 6px;
    pointer-events: none;
    border-color: var(--p-border-strong);
    border-style: solid;
    border-width: 0;
    transition: border-color var(--p-dur) var(--p-ease);
  }

  .p-page-card::before {
    top: -1px;
    left: -1px;
    border-top-width: 1px;
    border-left-width: 1px;
  }

  .p-page-card::after {
    right: -1px;
    bottom: -1px;
    border-right-width: 1px;
    border-bottom-width: 1px;
  }

  .p-page-card:hover,
  .p-page-card:focus-visible {
    border-color: var(--p-border-strong);
    background: var(--p-surface-2);
  }

  .p-page-card:hover::before,
  .p-page-card:hover::after,
  .p-page-card:focus-visible::before,
  .p-page-card:focus-visible::after {
    border-color: var(--p-accent);
  }

  .p-page-card.is-next {
    align-items: flex-end;
    text-align: right;
  }

  .p-page-card-dir {
    display: inline-flex;
    align-items: center;
    gap: 0.35rem;
    font-family: var(--p-font-sans);
    font-size: 0.6875rem;
    font-weight: 600;
    letter-spacing: var(--p-tracking-kicker);
    text-transform: uppercase;
    color: var(--p-fg-muted);
  }

  .p-page-card :global(.p-page-arrow) {
    transition:
      translate var(--p-dur) var(--p-ease),
      color var(--p-dur) var(--p-ease);
  }

  .p-page-card.is-prev:hover :global(.p-page-arrow),
  .p-page-card.is-prev:focus-visible :global(.p-page-arrow) {
    color: var(--p-accent);
    translate: -2px 0;
  }

  .p-page-card.is-next:hover :global(.p-page-arrow),
  .p-page-card.is-next:focus-visible :global(.p-page-arrow) {
    color: var(--p-accent);
    translate: 2px 0;
  }

  .p-page-card-group {
    font-size: var(--p-text-xs);
    color: var(--p-fg-subtle);
  }

  .p-page-card-title {
    font-size: 0.9375rem;
    font-weight: 700;
    line-height: 1.3;
    letter-spacing: -0.01em;
    color: var(--p-fg);
  }

  .p-page-card:hover .p-page-card-title,
  .p-page-card:focus-visible .p-page-card-title {
    color: var(--p-accent);
  }

  @media (width < 640px) {
    .p-pagination {
      grid-template-columns: minmax(0, 1fr);
    }

    .p-page-spacer {
      display: none;
    }
  }
</style>

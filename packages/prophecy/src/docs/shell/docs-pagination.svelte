<script lang="ts">
  import ArrowLeft from '@lucide/svelte/icons/arrow-left'
  import ArrowRight from '@lucide/svelte/icons/arrow-right'

  import type { DocsPageLink } from '#src/docs/nav'
  import { docsStrings } from '#src/docs/strings'

  export interface Props {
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
    display: flex;
    flex-direction: column;
    gap: 0.3rem;
    min-width: 0;
    height: 100%;
    padding-block: 0.625rem;
    color: var(--p-fg);
    text-decoration: none;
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
    font-size: 0.8125rem;
    font-weight: 500;
    white-space: nowrap;
    color: var(--p-fg-muted);
  }

  .p-page-card :global(.p-page-arrow) {
    flex: none;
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
    overflow-wrap: break-word;
    color: var(--p-fg-subtle);
  }

  .p-page-card-title {
    font-size: 1rem;
    font-weight: 550;
    overflow-wrap: break-word;
    line-height: 1.4;
    letter-spacing: -0.01em;
    color: var(--p-fg);
    transition: color var(--p-dur) var(--p-ease);
  }

  .p-page-card:hover .p-page-card-title,
  .p-page-card:focus-visible .p-page-card-title {
    color: var(--p-accent);
  }

  @media (width < 640px) {
    .p-pagination {
      grid-template-columns: minmax(0, 1fr);
      gap: 0.25rem;
    }

    .p-page-card + .p-page-card {
      padding-top: 0.875rem;
      border-top: 1px solid var(--p-border);
    }

    .p-page-spacer {
      display: none;
    }
  }
</style>

<!--
  @component
  Breadcrumb trail rendered above documentation articles.
-->
<script lang="ts">
  import ChevronRight from '@lucide/svelte/icons/chevron-right'

  import type { DocsBreadcrumb } from '../nav'
  import { docsStrings } from '../strings'

  export interface Props {
    readonly items: readonly DocsBreadcrumb[]
    readonly class?: string
  }

  let { items, class: className = '' }: Props = $props()
</script>

{#if items.length > 0}
  <nav
    class="p-breadcrumbs {className}"
    aria-label={docsStrings.nav.breadcrumb()}
  >
    <ol class="p-breadcrumbs-list">
      {#each items as item, index (`${index}-${item.title}`)}
        {@const isLast = index === items.length - 1}
        <li class="p-breadcrumbs-item">
          {#if index > 0}
            <ChevronRight
              size={12}
              strokeWidth={2}
              class="p-breadcrumbs-sep"
              aria-hidden="true"
            />
          {/if}
          {#if item.href && !isLast}
            <a href={item.href} class="p-breadcrumbs-link">{item.title}</a>
          {:else}
            <span
              class="p-breadcrumbs-current"
              aria-current={isLast ? 'page' : undefined}
            >
              {item.title}
            </span>
          {/if}
        </li>
      {/each}
    </ol>
  </nav>
{/if}

<style>
  .p-breadcrumbs {
    min-width: 0;
    max-width: 100%;
    overflow: hidden;
  }

  .p-breadcrumbs-list {
    display: flex;
    flex-wrap: nowrap;
    align-items: center;
    gap: 0.3rem;
    margin: 0;
    padding: 0;
    list-style: none;
    overflow: hidden;
  }

  .p-breadcrumbs-item {
    display: inline-flex;
    flex: 0 1 auto;
    align-items: center;
    gap: 0.3rem;
    font-size: 0.8125rem;
    font-weight: 500;
    line-height: 1.4;
    min-width: 0;
    overflow: hidden;
  }

  .p-breadcrumbs :global(.p-breadcrumbs-sep) {
    color: currentColor;
    flex: none;
  }

  .p-breadcrumbs-link,
  .p-breadcrumbs-current {
    min-width: 0;
    overflow: hidden;
    text-overflow: ellipsis;
    white-space: nowrap;
  }

  .p-breadcrumbs-link {
    color: var(--p-accent);
    text-decoration: none;
    transition: color var(--p-dur) var(--p-ease);
  }

  .p-breadcrumbs-link:hover,
  .p-breadcrumbs-link:focus-visible {
    color: var(--p-fg);
  }
</style>

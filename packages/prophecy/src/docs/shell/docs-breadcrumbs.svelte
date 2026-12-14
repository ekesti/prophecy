<!--
  @component
  Archival breadcrumb trail rendered above documentation articles.
-->
<script lang="ts">
  import ChevronRight from '@lucide/svelte/icons/chevron-right'

  import type { DocsBreadcrumb } from '#src/docs/nav.ts'
  import { docsStrings } from '#src/docs/strings.ts'

  interface Props {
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
    margin-bottom: 0.875rem;
  }

  .p-breadcrumbs-list {
    display: flex;
    flex-wrap: wrap;
    align-items: center;
    gap: 0.3rem;
    margin: 0;
    padding: 0;
    list-style: none;
  }

  .p-breadcrumbs-item {
    display: inline-flex;
    align-items: center;
    gap: 0.3rem;
    font-family: var(--p-font-sans);
    font-size: var(--p-text-xs);
    font-weight: 600;
    letter-spacing: var(--p-tracking-kicker);
    text-transform: uppercase;
    color: var(--p-fg-muted);
  }

  .p-breadcrumbs :global(.p-breadcrumbs-sep) {
    color: var(--p-fg-subtle);
    flex: none;
  }

  .p-breadcrumbs-link {
    color: var(--p-fg-muted);
    text-decoration: none;
    transition: color var(--p-dur) var(--p-ease);
  }

  .p-breadcrumbs-link:hover,
  .p-breadcrumbs-link:focus-visible {
    color: var(--p-accent);
  }

  .p-breadcrumbs-current {
    color: var(--p-fg);
  }
</style>

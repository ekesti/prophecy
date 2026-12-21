<!--
  @component
  Renders as `<a>` when `href` is set.
-->
<script lang="ts">
  import type { Snippet } from 'svelte'

  import { isExternalHref } from '#src/docs/shell/helpers'

  import Icon from '../icon.svelte'
  import Badge from './badge.svelte'

  export interface Props {
    readonly title?: string
    readonly href?: string
    readonly description?: string
    readonly badge?: string
    readonly target?: string
    readonly rel?: string
    readonly class?: string
    readonly children?: Snippet
  }

  let {
    title,
    href,
    description,
    badge,
    target,
    rel,
    class: className = '',
    children,
  }: Props = $props()

  const isExternal = $derived(
    target === '_blank' || Boolean(href && isExternalHref(href)),
  )
  const resolvedTarget = $derived(
    target ?? (isExternal ? '_blank' : undefined),
  )
  const resolvedRel = $derived(
    rel ??
      (resolvedTarget === '_blank' ? 'noopener noreferrer' : undefined),
  )
</script>

{#snippet card_inner()}
  {#if badge || href || title}
    <div class="p-card-head">
      {#if title}
        <span class="p-card-title">{title}</span>
      {/if}
      <span class="p-card-meta">
        {#if badge}
          <Badge variant="accent" label={badge} />
        {/if}
        {#if href}
          <Icon
            name={isExternal ? 'external' : 'arrow-right'}
            size={15}
            class="p-card-arrow"
          />
        {/if}
      </span>
    </div>
  {/if}
  {#if description}
    <p class="p-card-desc">{description}</p>
  {/if}
  {#if children}
    <div class="p-card-body">
      {@render children()}
    </div>
  {/if}
{/snippet}

{#if href}
  <a
    {href}
    target={resolvedTarget}
    rel={resolvedRel}
    class="p-card is-link {className}"
  >
    {@render card_inner()}
  </a>
{:else}
  <article class="p-card {className}">
    {@render card_inner()}
  </article>
{/if}

<style>
  .p-card {
    position: relative;
    display: flex;
    flex-direction: column;
    gap: 0.5rem;
    min-width: 0;
    padding: 1rem;
    border: 1px solid var(--p-border);
    border-radius: var(--p-radius-md);
    color: var(--p-fg);
    text-decoration: none;
    transition:
      border-color var(--p-dur) var(--p-ease),
      background-color var(--p-dur) var(--p-ease);
  }

  .p-card.is-link:hover,
  .p-card.is-link:focus-visible {
    border-color: var(--p-border-strong);
    background: var(--p-code-bg);
  }

  .p-card-head {
    display: flex;
    align-items: flex-start;
    justify-content: space-between;
    gap: 0.75rem;
  }

  .p-card-title {
    min-width: 0;
    font-family: var(--p-font-sans);
    font-size: 1rem;
    font-weight: 600;
    line-height: 1.4;
    letter-spacing: -0.01em;
    color: var(--p-fg);
  }

  .p-card-meta {
    display: inline-flex;
    align-items: center;
    gap: 0.375rem;
    flex: none;
    margin-top: 0.1em;
    white-space: nowrap;
  }

  .p-card :global(.p-card-arrow) {
    color: var(--p-fg-muted);
    transition:
      translate var(--p-dur) var(--p-ease),
      color var(--p-dur) var(--p-ease);
  }

  .p-card.is-link:hover :global(.p-card-arrow),
  .p-card.is-link:focus-visible :global(.p-card-arrow) {
    color: var(--p-accent);
    translate: 2px 0;
  }

  .p-card-desc,
  .p-card-body {
    margin: 0;
    font-size: var(--p-text-sm);
    line-height: 1.55;
    color: var(--p-fg-muted);
  }

  .p-card-body :global(> :first-child) {
    margin-top: 0;
  }

  .p-card-body :global(> :last-child) {
    margin-bottom: 0;
  }

  .p-card-body:empty {
    display: none;
  }
</style>

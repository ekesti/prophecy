<!--
  @component
  Archival hairline card with subtle 6px corner register ticks that brighten
  in vermilion accent on hover or focus. Renders as `<a>` when `href` is set.
-->
<script lang="ts">
  import type { Snippet } from 'svelte'

  import Icon from '../icon.svelte'
  import Badge from './badge.svelte'

  interface Props {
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
    target === '_blank' || Boolean(href && /^https?:\/\//i.test(href)),
  )
  const resolvedTarget = $derived(
    target ?? (isExternal ? '_blank' : undefined),
  )
  const resolvedRel = $derived(
    rel ??
      (resolvedTarget === '_blank' ? 'noopener noreferrer' : undefined),
  )
</script>

{#snippet cardInner()}
  {#if title || badge || href}
    <header class="p-card-head">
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
            size={14}
            class="p-card-arrow"
          />
        {/if}
      </span>
    </header>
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
    {@render cardInner()}
  </a>
{:else}
  <article class="p-card {className}">
    {@render cardInner()}
  </article>
{/if}

<style>
  .p-card {
    position: relative;
    display: flex;
    flex-direction: column;
    gap: 0.5rem;
    padding: 1.0625rem 1.125rem;
    border: 1px solid var(--p-border);
    border-radius: var(--p-radius-sm);
    background: var(--p-surface);
    color: var(--p-fg);
    text-decoration: none;
    transition:
      border-color var(--p-dur) var(--p-ease),
      background-color var(--p-dur) var(--p-ease);
  }

  /* Subtle 6px corner register ticks */
  .p-card::before,
  .p-card::after {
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

  .p-card::before {
    top: -1px;
    left: -1px;
    border-top-width: 1px;
    border-left-width: 1px;
  }

  .p-card::after {
    right: -1px;
    bottom: -1px;
    border-right-width: 1px;
    border-bottom-width: 1px;
  }

  .p-card.is-link:hover,
  .p-card.is-link:focus-visible {
    border-color: var(--p-border-strong);
    background: var(--p-surface-2);
  }

  .p-card.is-link:hover::before,
  .p-card.is-link:hover::after,
  .p-card.is-link:focus-visible::before,
  .p-card.is-link:focus-visible::after {
    border-color: var(--p-accent);
  }

  .p-card-head {
    display: flex;
    align-items: center;
    justify-content: space-between;
    gap: 0.5rem;
  }

  .p-card-title {
    font-family: var(--p-font-sans);
    font-size: 0.96875rem;
    font-weight: 700;
    line-height: 1.3;
    letter-spacing: -0.01em;
    color: var(--p-fg);
  }

  .p-card-meta {
    display: inline-flex;
    align-items: center;
    gap: 0.45rem;
    flex: none;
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
</style>

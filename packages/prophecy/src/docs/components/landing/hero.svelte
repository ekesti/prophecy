<!--
  @component
  `::hero` — the opening of a landing page, read top to bottom in one
  column: a headline (a `\n` in `title` breaks the line), a lead,
  `actions` (the first is the main one) and an `install` command.
  Whatever is inside the block, usually a `::lineform`, is the art
  beside it.
-->
<script lang="ts">
  import Check from '@lucide/svelte/icons/check'
  import Copy from '@lucide/svelte/icons/copy'
  import type { Snippet } from 'svelte'

  import { createClipboard } from '../../../ui/clipboard'
  import { linkAttrs } from '../../shell/helpers'
  import { docsStrings } from '../../strings'
  import Icon from '../icon.svelte'
  import type { Action } from './types'

  export interface Props {
    readonly title?: string
    readonly lead?: string
    readonly actions?: readonly Action[]
    readonly install?: string
    readonly class?: string
    readonly children?: Snippet
  }

  let {
    title,
    lead,
    actions = [],
    install,
    class: className = '',
    children,
  }: Props = $props()

  let copied = $state(false)
  const clipboard = createClipboard({
    onChange: (next) => {
      copied = next
    },
  })

  $effect(() => () => clipboard.destroy())
</script>

<section class="p-hero {className}" class:has-art={Boolean(children)}>
  <div class="p-hero-copy">
    {#if title}
      <h1 class="p-hero-title">{title}</h1>
    {/if}
    {#if lead}
      <p class="p-hero-lead">{lead}</p>
    {/if}
    {#if actions.length > 0}
      <div class="p-hero-actions">
        {#each actions as action, index (action.to)}
          <a
            {...linkAttrs(action.to)}
            class="p-hero-action"
            class:is-main={index === 0}
          >
            <span>{action.label}</span>
            <Icon
              name={
                linkAttrs(action.to).target ? 'external' : 'arrow-right'
              }
              size={15}
            />
          </a>
        {/each}
      </div>
    {/if}
    {#if install}
      <button
        type="button"
        class="p-hero-install"
        onclick={() => void clipboard.copy(install)}
        aria-label={`${docsStrings.page.copyCode()}: ${install}`}
      >
        <span class="p-hero-prompt" aria-hidden="true">$</span>
        <code>{install}</code>
        <span class="p-hero-copy-icon" aria-hidden="true">
          {#if copied}
            <Check size={14} strokeWidth={2.2} />
          {:else}
            <Copy size={14} strokeWidth={1.9} />
          {/if}
        </span>
      </button>
    {/if}
  </div>

  {#if children}
    <div class="p-hero-art">
      {@render children()}
    </div>
  {/if}
</section>

<style>
  .p-hero {
    display: grid;
    grid-template-columns: minmax(0, 1fr);
    align-items: center;
    gap: clamp(2rem, 5vw, 4.5rem);
    padding-top: clamp(2rem, 6vw, 5rem);
  }

  .p-hero.has-art {
    grid-template-columns: minmax(0, 5fr) minmax(0, 7fr);
  }

  .p-hero-copy {
    display: flex;
    flex-direction: column;
    align-items: flex-start;
    min-width: 0;
  }

  .p-hero-title {
    margin: 0;
    color: var(--p-fg);
    font-family: var(--p-font-display);
    font-size: clamp(2.25rem, 9vw, 4rem);
    font-weight: 700;
    line-height: 0.98;
    letter-spacing: -0.055em;
    white-space: pre-line;
    text-wrap: balance;
  }

  .p-hero-lead {
    max-width: 28rem;
    margin: 1.5rem 0 0;
    color: var(--p-fg-muted);
    font-size: 1.125rem;
    line-height: 1.55;
    text-wrap: pretty;
  }

  .p-hero-actions {
    display: flex;
    flex-wrap: wrap;
    align-items: center;
    gap: 1rem 1.5rem;
    margin-top: 2rem;
  }

  @media (width < 40rem) {
    .p-hero-actions {
      gap: 0.75rem 1.125rem;
    }
  }

  /* The main action: an ink key. The others: a word on a rule, as on
     Ekesti's own pages. */
  .p-hero-action {
    display: inline-flex;
    align-items: center;
    gap: 0.625rem;
    height: 2.75rem;
    color: var(--p-fg);
    font-size: 0.9375rem;
    font-weight: 600;
    text-decoration: none;
    white-space: nowrap;
    box-shadow: inset 0 -1px 0 var(--p-fg);
    transition:
      background-color var(--p-dur) var(--p-ease),
      color var(--p-dur) var(--p-ease);
  }

  .p-hero-action.is-main {
    padding-inline: 1.125rem 1rem;
    border-radius: 6px;
    background: var(--p-fg);
    box-shadow: none;
    color: var(--p-bg);
  }

  .p-hero-action :global(.p-icon) {
    transition: translate var(--p-dur) var(--p-ease);
  }

  .p-hero-action:hover :global(.p-icon),
  .p-hero-action:focus-visible :global(.p-icon) {
    translate: 3px 0;
  }

  .p-hero-action:not(.is-main):hover {
    color: var(--p-accent);
    box-shadow: inset 0 -1px 0 var(--p-accent);
  }

  .p-hero-action.is-main :global(.p-icon) {
    color: var(--p-accent);
  }

  .p-hero-install {
    display: flex;
    align-items: center;
    gap: 0.75rem;
    width: 100%;
    max-width: 26rem;
    margin-top: 1.5rem;
    padding: 0.75rem 0;
    border: 0;
    border-block: 1px dashed var(--p-border-strong);
    background: none;
    color: var(--p-fg);
    font-family: var(--p-font-mono);
    font-size: 0.875rem;
    text-align: left;
    cursor: pointer;
  }

  .p-hero-install code {
    flex: 1;
    overflow: hidden;
    text-overflow: ellipsis;
    white-space: nowrap;
  }

  .p-hero-prompt {
    color: var(--p-accent);
  }

  .p-hero-copy-icon {
    display: inline-flex;
    color: var(--p-fg-subtle);
    transition: color var(--p-dur) var(--p-ease);
  }

  .p-hero-install:hover .p-hero-copy-icon,
  .p-hero-install:focus-visible .p-hero-copy-icon {
    color: var(--p-accent);
  }

  .p-hero-art {
    min-width: 0;
  }

  .p-hero-art :global(> *) {
    margin-block: 0;
  }

  @container article (width < 56rem) {
    .p-hero.has-art {
      grid-template-columns: minmax(0, 1fr);
    }
  }
</style>

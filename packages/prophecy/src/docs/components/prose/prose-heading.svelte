<!--
  @component
  Shared Comark heading renderer (`h2`–`h4`). Preserves the exact `id`
  attribute required by SvelteKit prerender anchor checks and adds a quiet
  hover/focus `#` permalink copy anchor.
-->
<script lang="ts">
  import { onDestroy } from 'svelte'
  import type { Snippet } from 'svelte'

  import { docString } from '../context.ts'
  import Icon from '../icon.svelte'

  interface Props {
    readonly level: 2 | 3 | 4
    readonly id?: string
    readonly class?: string
    readonly children?: Snippet
    readonly [key: string]: unknown
  }

  let {
    level,
    id,
    class: className = '',
    children,
    ...rest
  }: Props = $props()

  let copied = $state(false)
  let resetTimer: ReturnType<typeof setTimeout> | undefined

  const tag = $derived(`h${level}` as 'h2' | 'h3' | 'h4')
  const anchorLabel = $derived(
    copied
      ? docString(['docs', 'page', 'copied'], 'Copied')
      : docString(
          ['docs', 'page', 'copyHeadingLink'],
          'Copy link to section',
        ),
  )

  onDestroy(() => clearTimeout(resetTimer))

  async function copyAnchor(event: MouseEvent): Promise<void> {
    if (!id) return
    event.preventDefault()

    const url = new URL(window.location.href)
    url.hash = id
    window.history.replaceState(null, '', `#${id}`)

    try {
      await navigator.clipboard.writeText(url.toString())
      copied = true
      clearTimeout(resetTimer)
      resetTimer = setTimeout(() => {
        copied = false
      }, 1600)
    } catch {
      copied = false
    }
  }
</script>

<svelte:element
  this={tag}
  {id}
  class="p-heading p-h{level} {className}"
  {...rest}
>
  <span class="p-heading-text">{@render children?.()}</span>
  {#if id}
    <a
      class="p-heading-anchor"
      class:is-copied={copied}
      href="#{id}"
      aria-label={anchorLabel}
      onclick={(event) => void copyAnchor(event)}
    >
      {#if copied}
        <Icon name="check" size={14} />
      {:else}
        <span aria-hidden="true">#</span>
      {/if}
    </a>
  {/if}
</svelte:element>

<style>
  .p-heading {
    position: relative;
    display: flex;
    align-items: baseline;
    gap: 0.45rem;
  }

  .p-heading-text {
    min-width: 0;
  }

  .p-heading-anchor {
    display: inline-flex;
    align-items: center;
    justify-content: center;
    flex: none;
    width: 1.35rem;
    height: 1.35rem;
    border-radius: var(--p-radius-sm);
    color: var(--p-fg-subtle);
    font-family: var(--p-font-mono);
    font-size: 0.85em;
    font-weight: 500;
    text-decoration: none;
    opacity: 0;
    transition:
      opacity var(--p-dur) var(--p-ease),
      color var(--p-dur) var(--p-ease),
      background-color var(--p-dur) var(--p-ease);
  }

  .p-heading:hover .p-heading-anchor,
  .p-heading-anchor:focus-visible,
  .p-heading-anchor.is-copied {
    opacity: 1;
  }

  .p-heading-anchor:hover,
  .p-heading-anchor:focus-visible {
    background: var(--p-surface);
    color: var(--p-accent);
  }

  .p-heading-anchor.is-copied {
    color: var(--p-accent);
  }
</style>

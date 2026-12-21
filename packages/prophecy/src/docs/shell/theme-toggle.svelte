<!--
  @component
  Light/dark color scheme toggle for Prophecy Docs (`theme.scheme === 'auto'`).
-->
<script lang="ts">
  import Moon from '@lucide/svelte/icons/moon'
  import Sun from '@lucide/svelte/icons/sun'
  import { onMount } from 'svelte'

  import { docsStrings } from '#src/docs/strings'

  import {
    applyThemeChoice,
    readCurrentTheme,
    THEME_STORAGE_KEY,
  } from './helpers'
  import type { ResolvedTheme } from './helpers'

  export interface Props {
    readonly class?: string
  }

  let { class: className = '' }: Props = $props()

  let current = $state<ResolvedTheme>('light')

  const nextTheme = $derived<ResolvedTheme>(
    current === 'dark' ? 'light' : 'dark',
  )
  const nextLabel = $derived(
    nextTheme === 'dark'
      ? docsStrings.theme.dark()
      : docsStrings.theme.light(),
  )
  const toggleLabel = $derived(
    `${docsStrings.theme.toggle()} (${nextLabel})`,
  )

  function toggle(): void {
    current = nextTheme
    applyThemeChoice(current)
  }

  onMount(() => {
    current = readCurrentTheme()
    const media = window.matchMedia('(prefers-color-scheme: dark)')
    const on_media_change = (event: MediaQueryListEvent): void => {
      try {
        if (window.localStorage.getItem(THEME_STORAGE_KEY)) return
      } catch {
        // Proceed with media preference if storage is unavailable.
      }
      current = event.matches ? 'dark' : 'light'
      document.documentElement.dataset.theme = current
    }

    media.addEventListener('change', on_media_change)
    return () => {
      media.removeEventListener('change', on_media_change)
    }
  })
</script>

<button
  type="button"
  class="p-key p-key-icon p-theme-toggle {className}"
  aria-label={toggleLabel}
  title={toggleLabel}
  aria-pressed={current === 'dark'}
  onclick={toggle}
>
  <span class="p-theme-icon is-sun" aria-hidden="true">
    <Sun size={15} strokeWidth={1.9} />
  </span>
  <span class="p-theme-icon is-moon" aria-hidden="true">
    <Moon size={15} strokeWidth={1.9} />
  </span>
</button>

<style>
  .p-theme-toggle,
  .p-theme-toggle[aria-pressed='true'] {
    display: grid;
    place-items: center;
    background: var(--p-key-bg);
    box-shadow: inset 0 0 0 1px var(--p-key-ring);
    color: var(--p-key-fg);
  }

  @media (hover: hover) {
    .p-theme-toggle:hover {
      background: var(--p-key-active-bg);
      box-shadow: inset 0 0 0 1px var(--p-key-active-ring);
      color: var(--p-key-active-fg);
    }
  }

  .p-theme-toggle:focus-visible {
    outline: 2px solid var(--p-focus-ring);
    outline-offset: 2px;
  }

  .p-theme-icon {
    grid-area: 1 / 1;
    display: inline-flex;
    align-items: center;
    justify-content: center;
    transition:
      rotate var(--p-dur-slow) var(--p-ease),
      opacity var(--p-dur) var(--p-ease);
  }

  /* Show moon in light mode (switch to dark) and sun in dark mode */
  .p-theme-icon.is-sun,
  :global(:root[data-theme='dark']) .p-theme-icon.is-moon {
    opacity: 0;
    rotate: -70deg;
  }

  :global(:root[data-theme='dark']) .p-theme-icon.is-sun {
    opacity: 1;
    rotate: 0deg;
  }

  @media (prefers-color-scheme: dark) {
    :global(:root:not([data-theme='light'])) .p-theme-icon.is-sun {
      opacity: 1;
      rotate: 0deg;
    }

    :global(:root:not([data-theme='light'])) .p-theme-icon.is-moon {
      opacity: 0;
    }
  }
</style>

<!--
  @component
  Light/dark color scheme toggle for Prophecy Docs (`theme.scheme === 'auto'`).
-->
<script lang="ts">
  import Moon from '@lucide/svelte/icons/moon'
  import Sun from '@lucide/svelte/icons/sun'
  import { onMount } from 'svelte'

  import { docsStrings } from '#src/docs/strings.ts'

  import {
    applyThemeChoice,
    readCurrentTheme,
    THEME_STORAGE_KEY,
  } from './helpers.ts'
  import type { ResolvedTheme } from './helpers.ts'

  interface Props {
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
    const onMediaChange = (event: MediaQueryListEvent): void => {
      try {
        if (window.localStorage.getItem(THEME_STORAGE_KEY)) return
      } catch {
        // Proceed with media preference if storage is unavailable.
      }
      current = event.matches ? 'dark' : 'light'
      document.documentElement.dataset.theme = current
    }

    media.addEventListener('change', onMediaChange)
    return () => {
      media.removeEventListener('change', onMediaChange)
    }
  })
</script>

<button
  type="button"
  class="p-theme-toggle {className}"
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
  .p-theme-toggle {
    display: inline-flex;
    align-items: center;
    justify-content: center;
    width: 32px;
    height: 32px;
    padding: 0;
    border: 1px solid var(--p-border);
    border-radius: var(--p-radius-md);
    background: var(--p-surface);
    color: var(--p-fg-muted);
    cursor: pointer;
    transition:
      background-color var(--p-dur) var(--p-ease),
      border-color var(--p-dur) var(--p-ease),
      color var(--p-dur) var(--p-ease);
  }

  .p-theme-toggle:hover,
  .p-theme-toggle:focus-visible {
    border-color: var(--p-border-strong);
    background: var(--p-surface-2);
    color: var(--p-fg);
  }

  .p-theme-icon {
    display: inline-flex;
    align-items: center;
    justify-content: center;
  }

  /* Show moon in light mode (switch to dark) and sun in dark mode */
  .p-theme-icon.is-sun {
    display: none;
  }

  :global(:root[data-theme='dark']) .p-theme-icon.is-sun {
    display: inline-flex;
  }

  :global(:root[data-theme='dark']) .p-theme-icon.is-moon {
    display: none;
  }

  @media (prefers-color-scheme: dark) {
    :global(:root:not([data-theme='light'])) .p-theme-icon.is-sun {
      display: inline-flex;
    }

    :global(:root:not([data-theme='light'])) .p-theme-icon.is-moon {
      display: none;
    }
  }
</style>

<!--
  @component
  Renders a crisp monochrome icon for a Git forge (`github`, `gitlab`,
  `codeberg`, `bitbucket`, `git`) or social link (`x`, `twitter`, `discord`,
  `bluesky`, `youtube`, `rss`, `mail`, fallback external/globe).
-->
<script lang="ts">
  import GitBranch from '@lucide/svelte/icons/git-branch'
  import Globe from '@lucide/svelte/icons/globe'
  import Mail from '@lucide/svelte/icons/mail'
  import Rss from '@lucide/svelte/icons/rss'

  import { detectForge } from '#src/docs/forge'
  import { GithubIcon } from '#src/ui'

  export interface Props {
    readonly icon?: string
    readonly href?: string
    readonly size?: number
    readonly class?: string
  }

  let {
    icon,
    href = '',
    size = 16,
    class: className = '',
  }: Props = $props()

  const HOST_ICONS: readonly (readonly [string, readonly string[]])[] = [
    ['x', ['x.com', 'twitter.com']],
    ['discord', ['discord.gg', 'discord.com']],
    ['bluesky', ['bsky.app']],
    ['youtube', ['youtube.com', 'youtu.be']],
  ]

  function match_host_icon(host: string): string | undefined {
    return HOST_ICONS.find(([, domains]) =>
      domains.some(
        (domain) => host === domain || host.endsWith(`.${domain}`),
      ),
    )?.[0]
  }

  function infer_from_host(url: string): string {
    try {
      const host = new URL(url).hostname.toLowerCase()
      const matched = match_host_icon(host)

      if (matched) return matched
      const forge = detectForge(url)

      return forge === 'git' ? 'globe' : forge
    } catch {
      return 'globe'
    }
  }

  function normalize_explicit(explicit: string | undefined): string {
    const raw = explicit?.trim().toLowerCase() ?? ''

    return raw === 'twitter' ? 'x' : raw
  }

  function resolve_kind(explicit: string | undefined, url: string): string {
    const raw = normalize_explicit(explicit)

    if (raw) return raw
    if (url.startsWith('mailto:')) return 'mail'
    return url ? infer_from_host(url) : 'git'
  }

  const kind = $derived(resolve_kind(icon, href))
</script>

{#if kind === 'github'}
  <GithubIcon {size} class={className} />
{:else if kind === 'gitlab'}
  <svg
    width={size}
    height={size}
    viewBox="0 0 24 24"
    fill="currentColor"
    class="p-brand-icon {className}"
    aria-hidden="true"
  >
    <path
      d="M22.65 14.39 12 22.13 1.35 14.39a.84.84 0 0 1-.3-.94l1.22-3.78 2.44-7.51a.42.42 0 0 1 .82 0l2.44 7.51h8.06l2.44-7.51a.42.42 0 0 1 .82 0l2.44 7.51 1.22 3.78a.84.84 0 0 1-.3.94Z"
    />
  </svg>
{:else if kind === 'codeberg' || kind === 'forgejo' || kind === 'gitea'}
  <svg
    width={size}
    height={size}
    viewBox="0 0 24 24"
    fill="currentColor"
    class="p-brand-icon {className}"
    aria-hidden="true"
  >
    <path
      d="M12 2A10 10 0 0 0 2 12c0 3.7 2 6.9 5 8.6L12 7.5l5 13.1c3-1.7 5-4.9 5-8.6A10 10 0 0 0 12 2Zm0 8.5 3.1 8.1a8 8 0 0 1-6.2 0L12 10.5Z"
    />
  </svg>
{:else if kind === 'bitbucket'}
  <svg
    width={size}
    height={size}
    viewBox="0 0 24 24"
    fill="currentColor"
    class="p-brand-icon {className}"
    aria-hidden="true"
  >
    <path
      d="M2.65 3a.65.65 0 0 0-.64.76l2.7 16.4a.88.88 0 0 0 .87.74h12.9a.66.66 0 0 0 .65-.56l2.7-16.58A.65.65 0 0 0 21.18 3H2.65ZM14.1 14.95H9.9L8.8 9.05h6.4l-1.1 5.9Z"
    />
  </svg>
{:else if kind === 'x'}
  <svg
    width={size}
    height={size}
    viewBox="0 0 24 24"
    fill="currentColor"
    class="p-brand-icon {className}"
    aria-hidden="true"
  >
    <path
      d="M18.244 2.25h3.308l-7.227 8.26 8.502 11.24H16.17l-5.214-6.817L4.99 21.75H1.68l7.73-8.835L1.254 2.25H8.08l4.713 6.231 5.45-6.231Zm-1.161 17.52h1.833L7.084 4.126H5.117L17.083 19.77Z"
    />
  </svg>
{:else if kind === 'discord'}
  <svg
    width={size}
    height={size}
    viewBox="0 0 24 24"
    fill="currentColor"
    class="p-brand-icon {className}"
    aria-hidden="true"
  >
    <path
      d="M20.317 4.37a19.8 19.8 0 0 0-4.885-1.515.074.074 0 0 0-.079.037c-.21.375-.444.864-.608 1.25a18.27 18.27 0 0 0-5.487 0 12.64 12.64 0 0 0-.617-1.25.077.077 0 0 0-.079-.037A19.74 19.74 0 0 0 3.677 4.37a.07.07 0 0 0-.032.027C.533 9.046-.32 13.58.099 18.057a.082.082 0 0 0 .031.057 19.9 19.9 0 0 0 5.993 3.03.078.078 0 0 0 .084-.028c.462-.63.874-1.295 1.226-1.994a.076.076 0 0 0-.041-.106 13.1 13.1 0 0 1-1.872-.892.077.077 0 0 1-.008-.128 10.2 10.2 0 0 0 .372-.292.074.074 0 0 1 .077-.01c3.928 1.793 8.18 1.793 12.062 0a.074.074 0 0 1 .078.01c.12.098.246.198.373.292a.077.077 0 0 1-.006.127 12.3 12.3 0 0 1-1.873.892.077.077 0 0 0-.041.107c.36.698.772 1.362 1.225 1.993a.076.076 0 0 0 .084.028 19.84 19.84 0 0 0 6.002-3.03.077.077 0 0 0 .032-.054c.5-5.177-.838-9.674-3.549-13.66a.061.061 0 0 0-.031-.028ZM8.02 15.33c-1.183 0-2.157-1.086-2.157-2.419 0-1.333.956-2.419 2.157-2.419 1.21 0 2.176 1.096 2.157 2.42 0 1.333-.956 2.418-2.157 2.418Zm7.975 0c-1.183 0-2.157-1.086-2.157-2.419 0-1.333.955-2.419 2.157-2.419 1.21 0 2.176 1.096 2.157 2.42 0 1.333-.946 2.418-2.157 2.418Z"
    />
  </svg>
{:else if kind === 'bluesky'}
  <svg
    width={size}
    height={size}
    viewBox="0 0 24 24"
    fill="currentColor"
    class="p-brand-icon {className}"
    aria-hidden="true"
  >
    <path
      d="M12 10.8c-1.087-2.114-4.046-6.053-6.798-7.995C2.566.944 1.561 1.266.902 1.565.139 1.908 0 3.08 0 3.768c0 .69.378 5.65.624 6.479.815 2.736 3.713 3.66 6.383 3.364.136-.02.275-.039.415-.056-.138.022-.276.04-.415.056-3.912.58-7.387 2.005-2.83 7.078 5.013 5.19 6.87-1.113 7.823-4.308.953 3.195 2.05 9.271 7.733 4.308 4.267-4.308 1.172-6.498-2.74-7.078a8.74 8.74 0 0 1-.415-.056c.14.017.279.036.415.056 2.67.297 5.568-.628 6.383-3.364.246-.828.624-5.79.624-6.478 0-.69-.139-1.861-.902-2.206-.659-.298-1.664-.62-4.3 1.24C16.046 4.748 13.087 8.687 12 10.8Z"
    />
  </svg>
{:else if kind === 'youtube'}
  <svg
    width={size}
    height={size}
    viewBox="0 0 24 24"
    fill="currentColor"
    class="p-brand-icon {className}"
    aria-hidden="true"
  >
    <path
      d="M23.5 6.19a3.02 3.02 0 0 0-2.12-2.14C19.5 3.5 12 3.5 12 3.5s-7.5 0-9.38.55A3.02 3.02 0 0 0 .5 6.19C0 8.07 0 12 0 12s0 3.93.5 5.81a3.02 3.02 0 0 0 2.12 2.14c1.88.55 9.38.55 9.38.55s7.5 0 9.38-.55a3.02 3.02 0 0 0 2.12-2.14C24 15.93 24 12 24 12s0-3.93-.5-5.81ZM9.55 15.57V8.43L15.82 12l-6.27 3.57Z"
    />
  </svg>
{:else if kind === 'rss'}
  <Rss {size} strokeWidth={2} class={className} aria-hidden="true" />
{:else if kind === 'mail'}
  <Mail {size} strokeWidth={2} class={className} aria-hidden="true" />
{:else if kind === 'git'}
  <GitBranch {size} strokeWidth={2} class={className} aria-hidden="true" />
{:else}
  <Globe {size} strokeWidth={2} class={className} aria-hidden="true" />
{/if}

<style>
  .p-brand-icon {
    display: block;
    flex: none;
  }
</style>

<!--
  @component
  Comark `pre` override: archival code well with filename/language title bar,
  one-click copy button, Shiki dual-theme lines, optional line numbers,
  CodeGroup integration, and clean Mermaid diagram container support.
-->
<script lang="ts">
  import { onDestroy } from 'svelte'
  import type { Snippet } from 'svelte'

  import { docString, getCodeGroupContext, toBool } from '../context.ts'
  import Icon from '../icon.svelte'

  interface Props {
    readonly language?: string
    readonly lang?: string
    readonly filename?: string
    readonly title?: string
    readonly raw?: string
    readonly highlights?: readonly number[]
    readonly lines?: boolean | string
    readonly showLineNumbers?: boolean | string
    readonly meta?: string
    readonly class?: string
    readonly children?: Snippet
    readonly [key: string]: unknown
  }

  let {
    language,
    lang,
    filename,
    title,
    raw,
    highlights: _highlights,
    lines,
    showLineNumbers,
    meta: _meta,
    class: className = '',
    children,
    ...rest
  }: Props = $props()

  const codeGroup = getCodeGroupContext()
  const resolvedLang = $derived((language ?? lang ?? '').trim())
  const resolvedName = $derived((filename ?? title ?? '').trim())

  const registration = codeGroup?.register({
    get label() {
      return resolvedName || resolvedLang || 'Code'
    },
    get badge() {
      return resolvedName && resolvedLang ? resolvedLang : undefined
    },
  })
  const MERMAID_KINDS: Readonly<Record<string, string>> = {
    'flowchart': 'Flowchart',
    'graph': 'Flowchart',
    'sequencediagram': 'Sequence Diagram',
    'statediagram': 'State Diagram',
    'statediagram-v2': 'State Diagram',
    'classdiagram': 'Class Diagram',
    'erdiagram': 'ER Diagram',
    'gantt': 'Gantt Chart',
    'pie': 'Pie Chart',
    'journey': 'User Journey',
    'gitgraph': 'Git Graph',
    'mindmap': 'Mindmap',
    'timeline': 'Timeline',
  }

  function firstMermaidDirective(source: string): string {
    const line = source
      .split(/\r?\n/)
      .map((entry) => entry.trim())
      .find((entry) => entry.length > 0 && !entry.startsWith('%%'))
    const [keyword = ''] = (line ?? '').split(/\s+/)

    return keyword.toLowerCase()
  }

  function detectMermaidLabel(source: string | undefined): string {
    if (!source) return 'Diagram'
    return MERMAID_KINDS[firstMermaidDirective(source)] ?? 'Diagram'
  }

  const isMermaid = $derived(resolvedLang.toLowerCase() === 'mermaid')
  const mermaidTitle = $derived(resolvedName || detectMermaidLabel(raw))
  const showLines = $derived(toBool(lines) || toBool(showLineNumbers))
  const isGrouped = $derived(Boolean(codeGroup && registration))
  const isActive = $derived(
    codeGroup && registration
      ? codeGroup.isActive(registration.value, registration.index)
      : true,
  )
  const hasHeader = $derived(
    !isGrouped && (Boolean(resolvedName) || Boolean(resolvedLang)),
  )

  let preEl = $state<HTMLPreElement | undefined>(undefined)
  let status = $state<'idle' | 'copied' | 'failed'>('idle')
  let resetTimer: ReturnType<typeof setTimeout> | undefined

  const copyLabel = $derived(
    docString(['docs', 'page', 'copyCode'], 'Copy'),
  )
  const copiedLabel = $derived(
    docString(['docs', 'page', 'copied'], 'Copied'),
  )
  const failedLabel = $derived(
    docString(['docs', 'page', 'copyFailed'], 'Copy failed'),
  )

  const buttonText = $derived(
    status === 'copied'
      ? copiedLabel
      : status === 'failed'
        ? failedLabel
        : copyLabel,
  )

  onDestroy(() => {
    clearTimeout(resetTimer)
    if (codeGroup && registration) codeGroup.unregister(registration.id)
  })

  async function copyCode(): Promise<void> {
    const source = raw ?? preEl?.textContent ?? ''

    try {
      await navigator.clipboard.writeText(source)
      status = 'copied'
    } catch {
      status = 'failed'
    }

    clearTimeout(resetTimer)
    resetTimer = setTimeout(() => {
      status = 'idle'
    }, 1800)
  }
</script>

{#snippet copyButton(floating: boolean)}
  <button
    type="button"
    class="p-code-copy"
    class:is-floating={floating}
    class:is-copied={status === 'copied'}
    class:is-failed={status === 'failed'}
    aria-label={buttonText}
    onclick={() => void copyCode()}
  >
    <Icon name={status === 'copied' ? 'check' : 'copy'} size={13} />
    <span class="p-code-copy-text">{buttonText}</span>
  </button>
{/snippet}

{#snippet codeBlock()}
  {#if isMermaid}
    <figure
      class="p-code p-mermaid"
      class:is-grouped={isGrouped}
      class:has-header={!isGrouped}
      data-mermaid=""
      data-mermaid-source={raw ?? ''}
    >
      {#if !isGrouped}
        <figcaption class="p-code-head">
          <span class="p-code-name">
            <Icon name="diagram" size={14} />
            <span>{mermaidTitle}</span>
          </span>
          <span class="p-code-actions">
            <span class="p-code-lang">mermaid</span>
            {@render copyButton(false)}
          </span>
        </figcaption>
      {:else}
        {@render copyButton(true)}
      {/if}
      <pre
        bind:this={preEl}
        class="p-code-pre p-mermaid-source {className}"
        {...rest}>{@render children?.()}</pre>
    </figure>
  {:else}
    <div
      class="p-code"
      class:p-code-lines={showLines}
      class:is-grouped={isGrouped}
      class:has-header={hasHeader}
      data-language={resolvedLang || undefined}
    >
      {#if hasHeader}
        <div class="p-code-head">
          <span class="p-code-name">{resolvedName}</span>
          <span class="p-code-actions">
            {#if resolvedLang}
              <span class="p-code-lang">{resolvedLang}</span>
            {/if}
            {@render copyButton(false)}
          </span>
        </div>
      {:else}
        {@render copyButton(true)}
      {/if}
      <pre
        bind:this={preEl}
        class="p-code-pre {className}"
        {...rest}>{@render children?.()}</pre>
    </div>
  {/if}
{/snippet}

{#if isGrouped && registration}
  <div
    class="p-code-panel"
    role="tabpanel"
    id={registration.panelId}
    aria-labelledby={registration.id}
    hidden={!isActive}
  >
    {@render codeBlock()}
  </div>
{:else}
  {@render codeBlock()}
{/if}

<style>
  .p-code {
    position: relative;
    margin: 1.5rem 0;
    border: 1px solid var(--p-border);
    border-radius: var(--p-radius-md);
    background: var(--p-code-bg);
    overflow: hidden;
  }

  .p-code.is-grouped {
    margin: 0;
    border: 0;
    border-radius: 0;
  }

  .p-code-head {
    display: flex;
    align-items: center;
    justify-content: space-between;
    gap: 0.75rem;
    margin: 0;
    min-height: 2.375rem;
    padding: 0.375rem 0.625rem 0.375rem 1rem;
    border-bottom: 1px solid var(--p-border);
    background: var(--p-code-header);
  }

  .p-code-name {
    display: inline-flex;
    align-items: center;
    gap: 0.45rem;
    min-width: 0;
    overflow: hidden;
    text-overflow: ellipsis;
    white-space: nowrap;
    font-family: var(--p-font-mono);
    font-size: 0.8125rem;
    font-weight: 500;
    color: var(--p-fg);
  }

  .p-code-actions {
    display: inline-flex;
    align-items: center;
    gap: 0.5rem;
    flex: none;
    margin-left: auto;
  }

  .p-code-lang {
    font-family: var(--p-font-mono);
    font-size: 0.6875rem;
    font-weight: 600;
    letter-spacing: var(--p-tracking-kicker);
    text-transform: uppercase;
    color: var(--p-fg-muted);
  }

  .p-code-copy {
    display: inline-flex;
    align-items: center;
    gap: 0.35rem;
    height: 1.625rem;
    padding: 0 0.5rem;
    border: 1px solid var(--p-border);
    border-radius: var(--p-radius-sm);
    background: var(--p-surface);
    color: var(--p-fg-muted);
    font-family: var(--p-font-sans);
    font-size: 0.6875rem;
    font-weight: 600;
    letter-spacing: 0.04em;
    text-transform: uppercase;
    cursor: pointer;
    transition:
      background-color var(--p-dur) var(--p-ease),
      border-color var(--p-dur) var(--p-ease),
      color var(--p-dur) var(--p-ease),
      opacity var(--p-dur) var(--p-ease);
  }

  .p-code-copy:hover,
  .p-code-copy:focus-visible {
    border-color: var(--p-border-strong);
    background: var(--p-surface-2);
    color: var(--p-fg);
  }

  .p-code-copy.is-copied {
    border-color: var(--p-accent);
    background: var(--p-accent);
    color: var(--p-accent-fg);
  }

  .p-code-copy.is-failed {
    border-color: var(--p-tone-danger);
    color: var(--p-tone-danger);
  }

  .p-code-copy.is-floating {
    position: absolute;
    top: 0.5rem;
    right: 0.5rem;
    z-index: 2;
    opacity: 0.72;
  }

  .p-code:hover .p-code-copy.is-floating,
  .p-code-copy.is-floating:focus-visible,
  .p-code-copy.is-floating.is-copied {
    opacity: 1;
  }

  .p-code-pre {
    margin: 0;
    padding: 0.9375rem 0;
    overflow-x: auto;
    background: transparent;
    color: var(--p-fg);
    font-family: var(--p-font-mono);
    font-size: 0.875rem;
    line-height: 1.65;
    tab-size: 2;
  }

  .p-code-pre :global(> code) {
    display: block;
    min-width: 100%;
    width: max-content;
    padding: 0;
    background: transparent;
    box-shadow: none;
    font-family: inherit;
    font-size: inherit;
    line-height: inherit;
  }

  .p-code-pre:not(:has(.line)) :global(> code) {
    padding-inline: 1.125rem;
  }

  .p-code-pre:not(:has(> code)) {
    padding-inline: 1.125rem;
  }

  .p-code:not(.has-header) .p-code-pre {
    padding-right: 4.5rem;
  }

  .p-mermaid {
    border-color: var(--p-border-strong);
    background: color-mix(in oklab, var(--p-surface) 75%, var(--p-code-bg));
  }

  .p-mermaid .p-code-name :global(svg) {
    color: var(--p-accent);
  }

  .p-mermaid-source {
    color: var(--p-fg);
    font-size: 0.8125rem;
    line-height: 1.6;
  }

  .p-code-panel[hidden] {
    display: none;
  }
</style>

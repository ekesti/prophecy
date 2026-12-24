<!--
  @component
  Comark `pre` override: code well with filename/language title bar,
  one-click copy button, dual-theme lines, optional line numbers,
  CodeGroup integration, and clean Mermaid diagram container support.
-->
<script lang="ts">
  import { onDestroy } from 'svelte'
  import type { Snippet } from 'svelte'

  import { createClipboard, scrollFade } from '../../../ui'
  import { docString, getCodeGroupContext, toBool } from '../context'
  import Icon from '../icon.svelte'
  import TabPanels from '../tab-panels.svelte'

  export interface Props {
    readonly language?: string
    readonly lang?: string
    readonly filename?: string
    readonly title?: string
    readonly raw?: string
    readonly svg?: string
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
    svg,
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

  function first_mermaid_directive(source: string): string {
    const line = source
      .split(/\r?\n/)
      .map((entry) => entry.trim())
      .find((entry) => entry.length > 0 && !entry.startsWith('%%'))
    const [keyword = ''] = (line ?? '').split(/\s+/)

    return keyword.toLowerCase()
  }

  function detect_mermaid_label(source: string | undefined): string {
    if (!source) return 'Diagram'
    return MERMAID_KINDS[first_mermaid_directive(source)] ?? 'Diagram'
  }

  const isMermaid = $derived(
    resolvedLang.toLowerCase() === 'mermaid' &&
      rest['data-raw'] === undefined,
  )
  const hasMermaidSvg = $derived(isMermaid && Boolean(svg))
  const mermaidTitle = $derived(resolvedName || detect_mermaid_label(raw))
  const showLines = $derived(toBool(lines) || toBool(showLineNumbers))
  const hasFocusLines = $derived(rest['data-has-focus'] !== undefined)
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
  let showMermaidSource = $state(false)
  let copied = $state(false)
  let failed = $state(false)
  let failTimer: ReturnType<typeof setTimeout> | undefined

  const clipboard = createClipboard({
    resetMs: 1800,
    onChange: (next) => {
      copied = next
      if (next) {
        failed = false
        clearTimeout(failTimer)
      }
    },
  })

  const status = $derived<'idle' | 'copied' | 'failed'>(
    copied ? 'copied' : failed ? 'failed' : 'idle',
  )

  const copyLabel = $derived(
    docString(['docs', 'page', 'copyCode'], 'Copy'),
  )
  const copiedLabel = $derived(
    docString(['docs', 'page', 'copied'], 'Copied'),
  )
  const failedLabel = $derived(
    docString(['docs', 'page', 'copyFailed'], 'Copy failed'),
  )
  const sourceLabel = $derived(
    docString(['docs', 'page', 'viewSource'], 'Source'),
  )
  const diagramLabel = $derived(
    docString(['docs', 'page', 'viewDiagram'], 'Diagram'),
  )
  const toggleLabel = $derived(
    showMermaidSource ? diagramLabel : sourceLabel,
  )

  const buttonText = $derived(
    status === 'copied'
      ? copiedLabel
      : status === 'failed'
        ? failedLabel
        : copyLabel,
  )

  onDestroy(() => {
    clearTimeout(failTimer)
    clipboard.destroy()
    if (codeGroup && registration) codeGroup.unregister(registration.id)
  })

  async function copy_code(): Promise<void> {
    const source = raw ?? preEl?.textContent ?? ''
    const ok = await clipboard.copy(source)

    if (!ok) {
      failed = true
      clearTimeout(failTimer)
      failTimer = setTimeout(() => {
        failed = false
      }, 1800)
    }
  }
</script>

{#snippet copy_button(floating: boolean)}
  <button
    type="button"
    class="p-code-copy"
    class:is-floating={floating}
    class:is-copied={status === 'copied'}
    class:is-failed={status === 'failed'}
    aria-label={buttonText}
    title={buttonText}
    onclick={() => void copy_code()}
  >
    <Icon name={status === 'copied' ? 'check' : 'copy'} size={13} />
    <span class="p-code-copy-text">{buttonText}</span>
  </button>
{/snippet}

{#snippet code_block()}
  {#if isMermaid}
    <figure
      class="p-code p-mermaid"
      class:is-grouped={isGrouped}
      class:has-header={!isGrouped}
      class:is-rendered={hasMermaidSvg && !showMermaidSource}
      data-mermaid=""
      data-mermaid-rendered={hasMermaidSvg ? '' : undefined}
      data-mermaid-source={raw ?? ''}
    >
      {#if !isGrouped || hasMermaidSvg}
        <figcaption class="p-code-head">
          <span class="p-code-name">
            <Icon name="diagram" size={14} />
            <span>{mermaidTitle}</span>
          </span>
          <span class="p-code-actions">
            {#if hasMermaidSvg}
              <button
                type="button"
                class="p-code-copy p-mermaid-toggle"
                title={toggleLabel}
                aria-label={toggleLabel}
                onclick={() => {
                  showMermaidSource = !showMermaidSource
                }}
              >
                <Icon
                  name={showMermaidSource ? 'diagram' : 'code'}
                  size={13}
                />
                <span>{toggleLabel}</span>
              </button>
            {:else}
              <span class="p-code-lang">mermaid</span>
            {/if}
            {@render copy_button(isGrouped)}
          </span>
        </figcaption>
      {:else}
        {@render copy_button(true)}
      {/if}
      {#if hasMermaidSvg}
        <TabPanels class="p-mermaid-panels" active={toggleLabel}>
          {#if showMermaidSource}
            <pre
              bind:this={preEl}
              class="p-code-pre p-mermaid-source"
              {@attach scrollFade(32)}
            ><code>{raw ?? ''}</code></pre>
          {:else}
            <div
              class="p-mermaid-stage"
              role="img"
              aria-label={mermaidTitle}
              {@attach scrollFade(32)}
            >
              {@html svg}
            </div>
          {/if}
        </TabPanels>
      {:else}
        <pre
          bind:this={preEl}
          class="p-code-pre p-mermaid-source {className}"
          {@attach scrollFade(32)}
          {...rest}
          >{@render children?.()}</pre>
      {/if}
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
          <span class="p-code-name">
            {resolvedName || resolvedLang}
          </span>
          <span class="p-code-actions">
            {#if resolvedName && resolvedLang}
              <span class="p-code-lang">{resolvedLang}</span>
            {/if}
            {@render copy_button(false)}
          </span>
        </div>
      {:else}
        {@render copy_button(true)}
      {/if}
      <!-- svelte-ignore a11y_no_noninteractive_tabindex -->
      <pre
        bind:this={preEl}
        class="p-code-pre {className}"
        tabindex={hasFocusLines ? 0 : undefined}
        {@attach scrollFade(32)}
        {...rest}
        >{@render children?.()}</pre>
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
    {@render code_block()}
  </div>
{:else}
  {@render code_block()}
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
    position: static;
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
    min-height: 2.75rem;
    padding: 0.375rem 0.625rem 0.375rem 1.125rem;
    border-bottom: 1px solid var(--p-border);
    background: var(--p-code-header);
    color: var(--p-body);
  }

  .p-code-name {
    display: block;
    min-width: 0;
    overflow: hidden;
    text-overflow: ellipsis;
    white-space: nowrap;
    font-family: var(--p-font-mono);
    font-size: 0.8125rem;
    font-weight: 500;
    color: inherit;
  }

  .p-code-actions {
    display: inline-flex;
    align-items: center;
    gap: 0.5rem;
    flex: none;
    margin-left: auto;
  }

  .p-code-lang {
    flex: none;
    font-family: var(--p-font-mono);
    font-size: var(--p-text-xs);
    color: var(--p-fg-muted);
    white-space: nowrap;
  }

  .p-code-copy {
    position: relative;
    display: inline-flex;
    align-items: center;
    flex: none;
    gap: 0.35rem;
    height: 1.875rem;
    padding: 0 0.5rem;
    border: 0;
    border-radius: var(--p-radius-sm);
    background: transparent;
    color: var(--p-fg-muted);
    font-family: var(--p-font-sans);
    font-size: var(--p-text-xs);
    font-weight: 500;
    white-space: nowrap;
    cursor: pointer;
    transition:
      background-color var(--p-dur) var(--p-ease),
      color var(--p-dur) var(--p-ease);
  }

  .p-code-copy:hover,
  .p-code-copy:focus-visible {
    background: var(--p-surface-2);
    color: var(--p-fg);
  }

  .p-code-copy.is-copied {
    color: var(--p-tone-tip);
  }

  .p-code-copy.is-failed {
    color: var(--p-tone-danger);
  }

  @media (pointer: coarse) {
    .p-code-copy::after {
      content: '';
      position: absolute;
      inset: -6px;
    }
  }

  .p-code-copy.is-floating {
    position: absolute;
    top: 0.5rem;
    right: 0.5rem;
    z-index: 2;
  }

  .is-grouped .p-code-copy.is-floating {
    top: 0.4375rem;
  }

  .p-code-copy.is-floating:not(.is-failed) .p-code-copy-text {
    display: none;
  }

  .p-code-pre {
    margin: 0;
    padding: 1rem 0;
    overflow-x: auto;
    border: 0;
    border-radius: 0;
    background: transparent;
    box-shadow: none;
    color: var(--p-fg);
    font-family: var(--p-font-mono);
    font-size: 0.875rem;
    letter-spacing: 0;
    line-height: 1.65;
    tab-size: 2;
    -webkit-text-size-adjust: 100%;
    text-size-adjust: 100%;
  }

  .p-code .p-code-pre :global(> code) {
    display: block;
    min-width: 100%;
    width: max-content;
    margin: 0;
    padding: 0;
    border: 0;
    border-radius: 0;
    background: transparent;
    box-shadow: none;
    color: inherit;
    font-family: inherit;
    font-size: inherit;
    line-height: inherit;
  }

  .p-code .p-code-pre:not(:has(:global(.line))) :global(> code) {
    padding-inline: 1.125rem;
  }

  .p-code .p-code-pre:not(:has(> code)) {
    padding-inline: 1.125rem;
  }

  .p-code:not(.has-header, .is-grouped) .p-code-pre {
    margin-right: 2.875rem;
  }

  .p-mermaid {
    border-color: var(--p-border);
    background: var(--p-mermaid-bg);
  }

  .p-mermaid .p-code-name :global(svg) {
    margin-right: 0.45rem;
    vertical-align: -0.15em;
    color: var(--p-accent);
  }

  .p-mermaid .p-code-name {
    font-family: var(--p-font-sans);
    font-weight: 550;
  }

  .p-mermaid-toggle {
    color: var(--p-body);
    background: var(--p-code-bg);
    box-shadow: inset 0 0 0 1px var(--p-border);
  }

  .p-mermaid :global(.p-mermaid-panels) {
    overflow: clip;
  }

  .p-mermaid-stage {
    display: flex;
    justify-content: safe center;
    padding-block: 0.5rem;
    overflow-x: auto;
    background: radial-gradient(
        circle,
        color-mix(in oklab, var(--p-fg) 9%, transparent) 0.75px,
        transparent 1px
      )
      center / 18px 18px;
  }

  .p-mermaid-stage :global(svg.p-mermaid-svg) {
    --_text: var(--fg, var(--p-fg));
    --_text-sec: var(--muted, var(--p-fg-muted));
    --_text-muted: var(--muted, var(--p-fg-muted));
    --_text-faint: color-mix(
      in oklab,
      var(--p-fg) 65%,
      var(--p-mermaid-bg)
    );
    --_line: var(--line, var(--p-mermaid-line));
    --_arrow: var(--accent, var(--p-accent));
    --_node-fill: var(--surface, var(--p-mermaid-surface));
    --_node-stroke: var(--border, var(--p-mermaid-border));
    --_group-fill: color-mix(
      in oklab,
      var(--p-mermaid-surface) 45%,
      var(--p-mermaid-bg)
    );
    --_group-hdr: var(--p-code-header);
    --_inner-stroke: var(--p-border);
    --_key-badge: color-mix(in oklab, var(--p-fg) 8%, var(--p-mermaid-bg));
    display: block;
    flex: none;
    width: clamp(
      calc(var(--p-mmd-w, 100%) * 0.9),
      100%,
      var(--p-mmd-w, 100%)
    );
    height: auto;
  }

  .p-mermaid-stage :global(svg.p-mermaid-svg text) {
    font-family: var(--p-font-sans);
    letter-spacing: -0.01em;
  }

  .p-mermaid-stage :global(.node[data-shape='rectangle'] > rect) {
    rx: var(--p-radius-xs);
    ry: var(--p-radius-xs);
  }

  .p-mermaid-stage :global(svg.p-mermaid-svg .mono) {
    font-family: var(--p-font-mono);
    letter-spacing: 0;
  }

  .p-mermaid-source {
    color: var(--p-fg);
    font-size: 0.8125rem;
    line-height: 1.6;
  }

  .p-code-panel[hidden] {
    display: none;
  }

  @container article (width < 36rem) {
    .p-code-head {
      gap: 0.375rem;
      padding-inline: 0.875rem 0.375rem;
    }

    .p-code-actions {
      gap: 0.25rem;
    }

    .p-code-copy {
      min-width: 2.125rem;
      height: 2.125rem;
      justify-content: center;
    }

    .p-code-lang,
    .p-code-copy:not(.is-failed) .p-code-copy-text {
      display: none;
    }

    .p-code-pre {
      font-size: 0.8125rem;
    }
  }
</style>

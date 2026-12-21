<!--
  @component
  A command to run, such as how to install a project: one line on a dark
  well, with a key that copies it and a status line above it.
-->
<script lang="ts">
  import { strings } from '@ekesti/prophecy/runtime'
  import Check from '@lucide/svelte/icons/check'
  import Copy from '@lucide/svelte/icons/copy'
  import { onDestroy } from 'svelte'

  import './presets.css'

  const t = strings('command', {
    copy: 'Copy {command}',
    failed: 'Copy failed',
  })

  interface _Props {
    label: string
    command: string
    /**
     * What the key says once the line is copied.
     */
    copied: string
  }

  let { label, command, copied }: _Props = $props()

  let status = $state<'idle' | 'copied' | 'failed'>('idle')
  const message = $derived({
    idle: label,
    copied,
    failed: t.failed(),
  })
  let reset: ReturnType<typeof setTimeout> | undefined

  onDestroy(() => clearTimeout(reset))

  async function copy(): Promise<void> {
    try {
      await navigator.clipboard.writeText(command)
      status = 'copied'
    } catch {
      status = 'failed'
    }
    clearTimeout(reset)
    reset = setTimeout(() => {
      status = 'idle'
    }, 1600)
  }
</script>

<article class="preset command">
  <svg class="prompt" viewBox="0 0 78 40" aria-hidden="true">
    <path d="M0 0H16L32 20 16 40H0L16 20Z" />
    <path class="cursor" d="M34 32H78V40H34Z" />
  </svg>
  <span class="small" role="status" class:feedback={status !== 'idle'}>
    {message[status]}
  </span>
  <div class="well">
    <code title={command}>{command}</code>
    <button
      type="button"
      onclick={() => void copy()}
      aria-label={t.copy({ command })}
      class:done={status === 'copied'}
    >
      {#if status === 'copied'}
        <Check size="1.1em" aria-hidden="true" />
      {:else}
        <Copy size="1.1em" aria-hidden="true" />
      {/if}
    </button>
  </div>
</article>

<style>
  .command {
    justify-content: flex-end;
    padding: var(--pad);
    border-radius: 0.25rem;
    background: var(--panel);
  }

  .prompt {
    flex: none;
    width: min(40cqw, 42cqh);
    margin-bottom: auto;
    fill: var(--on-ink-2);
    mask: radial-gradient(circle, black 1px, transparent 1.3px) 0 0 / 3px
      3px;
  }

  .cursor {
    fill: var(--accent);
    transition: translate var(--turn);
  }

  .command:has(button:is(:hover, :focus-visible)) .cursor {
    translate: 0 -12%;
  }

  .well {
    flex: none;
    display: flex;
    align-items: center;
    gap: 0.4em;
    padding: 0.4em 0.4em 0.4em 0.7em;
    border-radius: 0.25rem;
    background: #0c0b0a;
    box-shadow: inset 0 0 0 1px var(--line);
  }

  code {
    flex: 1;
    min-width: 0;
    font:
      500 clamp(0.6875rem, 4.2cqw, 0.8125rem) / 1.45 ui-monospace,
      monospace;
    overflow-wrap: anywhere;
  }

  code::before {
    content: '$ ';
    color: var(--accent);
    user-select: none;
  }

  .command .feedback {
    color: var(--accent);
  }

  button {
    display: grid;
    place-items: center;
    flex: none;
    width: clamp(1.5rem, 16cqmin, 2rem);
    aspect-ratio: 1;
    border-radius: 0.2rem;
    color: var(--accent);
    background: var(--panel-2);
    transition:
      background-color var(--turn),
      color var(--turn);
  }

  button:is(:hover, :focus-visible, .done) {
    background: var(--accent);
    color: var(--ink);
  }

  @container (height < 9rem) or (width < 8rem) {
    .prompt {
      display: none;
    }
  }

  @container piece (height < 6rem) {
    .command {
      justify-content: center;
      padding: 4px;
    }

    .command .small {
      position: absolute;
      clip-path: inset(50%);
    }
  }

  @container piece (height < 6rem) and (width >= 23rem) {
    .command {
      flex-direction: row;
      align-items: center;
      padding-inline: var(--pad);
    }

    .command .small {
      position: static;
      clip-path: none;
    }

    .well {
      flex: 1;
      min-width: 0;
    }
  }

  @container (width < 8rem) {
    code::before {
      display: none;
    }

    code {
      flex: none;
      max-width: 100%;
      font-size: min(15cqw, 0.6875rem);
    }

    .well {
      flex-direction: column;
      align-items: flex-start;
      padding: 0;
      background: none;
      box-shadow: none;
    }

    .command .small {
      font-size: min(12cqw, 0.5625rem);
    }
  }
</style>

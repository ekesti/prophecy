<!--
  @component
  A command to run, such as how to install a project: one line on a dark
  well, with a key that copies it. On hover the key comes up; on a click
  the line is copied and the key says so.
-->
<script lang="ts">
  import Check from '@lucide/svelte/icons/check'
  import Copy from '@lucide/svelte/icons/copy'

  import { hover, parts } from './motion.ts'

  import './presets.css'

  interface Props {
    label: string
    command: string
    /**
     * What the key says once the line is copied.
     */
    copied: string
  }

  let { label, command, copied }: Props = $props()

  let done = $state(false)
  let reset: ReturnType<typeof setTimeout> | undefined

  async function copy(): Promise<void> {
    await navigator.clipboard.writeText(command)
    done = true
    clearTimeout(reset)
    reset = setTimeout(() => {
      done = false
    }, 1600)
  }
</script>

<article
  class="preset command"
  {@attach hover((gsap, node) =>
    gsap
      .timeline({ defaults: { duration: 0.3, ease: 'power3.out' } })
      .to(parts(node, 'key'), { y: 0, opacity: 1 }, 0),
  )}
>
  <span class="small">{label}</span>
  <div class="well">
    <code><span class="prompt" aria-hidden="true">$</span> {command}</code>
    <button
      class="key"
      type="button"
      data-part="key"
      onclick={() => void copy()}
      aria-label={done ? copied : `${label}: ${command}`}
    >
      {#if done}
        <Check size="1em" aria-hidden="true" />
        <span class="small">{copied}</span>
      {:else}
        <Copy size="1em" aria-hidden="true" />
      {/if}
    </button>
  </div>
</article>

<style>
  .command {
    justify-content: flex-end;
    padding: var(--pad);
    border-radius: 0.5rem;
    background: var(--panel);
  }

  .well {
    display: flex;
    align-items: center;
    gap: 0.5rem;
    padding: 0.6rem 0.75rem;
    border-radius: 0.375rem;
    background: #0c0b0a;
    box-shadow: inset 0 0 0 1px var(--line);
  }

  code {
    flex: 1;
    min-width: 0;
    overflow: hidden;
    font: 600 1em / 1.3 var(--grotesk);
    letter-spacing: 0.03em;
    text-overflow: ellipsis;
    white-space: nowrap;
  }

  .prompt {
    color: var(--accent);
  }

  .key {
    display: flex;
    align-items: center;
    gap: 0.3rem;
    padding: 0.25rem 0.4rem;
    border: 0;
    border-radius: 0.25rem;
    background: var(--accent);
    color: var(--ink);
    cursor: pointer;
    transform: translateY(0.25rem);
    opacity: 0;
  }

  .key:focus-visible {
    outline: 2px solid var(--accent);
    outline-offset: 2px;
  }

  .key .small {
    color: inherit;
  }

  @media (prefers-reduced-motion: reduce) {
    .key {
      transform: none;
      opacity: 1;
    }
  }
</style>

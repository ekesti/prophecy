<!--
  @component
  A release: what it is called and what changed, its version a small
  tag over a heavy accent rule, its changes as a short list. On hover the
  changes come forward one after another, each marked by kind.
-->
<script lang="ts">
  import { hover, parts } from './motion.ts'

  import './presets.css'

  interface Change {
    /**
     * What kind of change, as a short tag.
     */
    kind: string
    text: string
  }

  interface Props {
    project: string
    version: string
    title: string
    changes: readonly Change[]
  }

  let { project, version, title, changes }: Props = $props()
</script>

<article
  class="preset release"
  {@attach hover((gsap, node) =>
    gsap.timeline().to(parts(node, 'change'), {
      x: '0.25rem',
      duration: 0.3,
      ease: 'power2.out',
      stagger: 0.06,
    }),
  )}
>
  <header class="slug">
    <span class="small">{project}</span>
    <span class="tag tabular">{version}</span>
  </header>
  <h3 class="title">{title}</h3>
  <ul class="changes secondary">
    {#each changes as change (change.text)}
      <li data-part="change">
        <span class="kind small">{change.kind}</span>
        <span>{change.text}</span>
      </li>
    {/each}
  </ul>
</article>

<style>
  .release {
    padding: var(--pad);
    border-top: 0.3rem solid var(--accent);
    background: var(--panel);
  }

  .tag {
    padding: 0.1em 0.5em;
    border: 1px solid var(--accent);
    border-radius: 999px;
    color: var(--accent);
    font-size: var(--small);
    font-weight: 700;
  }

  .title {
    font: 800 min(15cqh, 10cqw) / 1.05 var(--grotesk);
    letter-spacing: -0.01em;
  }

  .changes {
    display: flex;
    flex-direction: column;
    gap: 0.3rem;
    margin-top: auto;
  }

  li {
    display: flex;
    align-items: baseline;
    gap: 0.5rem;
  }

  .kind {
    flex: none;
    width: 4.5em;
  }
</style>

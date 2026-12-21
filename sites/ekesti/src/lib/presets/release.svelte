<!--
  @component
  A release: what it is called and what changed, its version a small
  tag over a heavy accent rule, its changes as a short list marked by kind.
-->
<script lang="ts">
  import './presets.css'

  interface _Change {
    /**
     * What kind of change, as a short tag.
     */
    kind: string
    text: string
  }

  interface _Props {
    project: string
    version: string
    title: string
    changes: readonly _Change[]
  }

  let { project, version, title, changes }: _Props = $props()
</script>

<article class="preset release">
  <header class="slug">
    <span class="small">{project}</span>
    <span class="tag tabular">{version}</span>
  </header>
  <h3 class="title">{title}</h3>
  <ul class="changes secondary">
    {#each changes as change (change.text)}
      <li>
        <span class="kind small">{change.kind}</span>
        <span>{change.text}</span>
      </li>
    {/each}
  </ul>
</article>

<style>
  .release {
    padding: var(--pad);
    border-top: clamp(2px, 2cqmin, 5px) solid var(--accent);
    background: var(--panel);
  }

  .tag {
    padding: 0.1em 0.5em;
    border: 1px solid var(--accent);
    border-radius: 0.125rem;
    color: var(--accent);
    font-size: var(--small);
    font-weight: 700;
    transition:
      background-color var(--turn),
      color var(--turn);
  }

  .tag:hover {
    color: var(--ink);
    background: var(--paper);
  }

  .title {
    font: 800 min(15cqh, 10cqw) / 1.05 var(--grotesk);
    letter-spacing: -0.01em;
  }

  .changes {
    --row-pad: 0.2em;
    margin-top: auto;
    padding-top: 0.6em;
    border-top: 1px solid var(--line);
  }

  li {
    display: flex;
    align-items: baseline;
    gap: 0.6em;
  }

  .kind {
    flex: none;
    width: 4.5em;
  }

  @container (height < 8rem) {
    .changes {
      display: none;
    }
  }

  @container (width < 10rem) {
    .slug .small {
      display: none;
    }

    .title {
      font-size: 15cqw;
      font-stretch: 68%;
    }

    .tag {
      font-size: min(13cqw, 0.5625rem);
    }
  }
</style>

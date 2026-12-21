<!--
  @component
  A project: a dark panel with its top corner cut, its code, name, a line
  on what it does, its version and one fact about it. On hover the cut
  corner fills with the accent and an arrow comes out of it, to say the
  project opens.
-->
<script lang="ts">
  import ArrowUpRight from '@lucide/svelte/icons/arrow-up-right'

  import './presets.css'

  interface _Props {
    code: string
    name: string
    text: string
    version: string
    /**
     * One fact, at the foot opposite the version.
     */
    meta: string
  }

  let { code, name, text, version, meta }: _Props = $props()
</script>

<article class="preset repo">
  <span class="corner" aria-hidden="true">
    <ArrowUpRight size="55%" strokeWidth={2} />
  </span>
  <span class="chip">{code}</span>
  <h3 class="name">{name}</h3>
  <p class="text secondary">{text}</p>
  <footer class="foot">
    <span class="small tabular">{version}</span>
    <span class="small">{meta}</span>
  </footer>
</article>

<style>
  .repo {
    --cut: clamp(1.25rem, 19cqmin, 2.5rem);
    padding: var(--pad);
    border-radius: 0.25rem 0 0.25rem 0.25rem;
    isolation: isolate;
  }

  .repo::before {
    content: '';
    position: absolute;
    inset: 0;
    z-index: -1;
    background: var(--panel);
    clip-path: polygon(
      0 0,
      calc(100% - var(--cut)) 0,
      100% var(--cut),
      100% 100%,
      0 100%
    );
  }

  .corner {
    position: absolute;
    top: 0;
    right: 0;
    display: grid;
    place-items: center;
    width: var(--cut);
    height: var(--cut);
    color: var(--ink);
  }

  .corner::before {
    content: '';
    position: absolute;
    inset: 0;
    z-index: -1;
    background: var(--panel-2);
    clip-path: polygon(0 0, 0 0, 100% 100%, 0 100%);
    transition:
      clip-path var(--turn),
      background-color var(--turn);
  }

  .corner :global(svg) {
    opacity: 0;
    translate: -20% 20%;
    transition:
      translate var(--turn),
      opacity var(--turn);
  }

  .repo:has(.name:hover, .corner:hover) .corner::before {
    background: var(--paper);
    clip-path: polygon(0 0, 100% 0, 100% 100%, 0 100%);
  }

  .repo:has(.name:hover, .corner:hover) .corner :global(svg) {
    opacity: 1;
    translate: none;
  }

  .text {
    color: var(--on-ink-2);
    text-wrap: pretty;
  }

  .foot {
    display: flex;
    align-items: center;
    justify-content: space-between;
    margin-top: auto;
    padding-top: 0.6em;
    border-top: 1px solid var(--line);
  }

  @container (width < 8rem) {
    .foot span:last-child {
      display: none;
    }
  }

  @container piece (height < 9.5rem) or (width < 10rem) {
    .text {
      display: none;
    }

    .name {
      font-size: min(24cqh, 18cqw);
    }
  }

  @container piece (height < 6rem) {
    .foot {
      display: none;
    }

    .repo {
      justify-content: center;
    }
  }

  @container piece (width < 6rem) {
    .repo {
      --cut: 0px;
      padding: 0;
      justify-content: center;
      align-items: center;
    }

    .corner,
    .foot,
    .chip,
    .text {
      display: none;
    }

    .name {
      transition: color var(--turn);
    }

    .name:hover {
      color: var(--paper);
    }
  }
</style>

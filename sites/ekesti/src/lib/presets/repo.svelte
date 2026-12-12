<!--
  @component
  A project: a dark panel with its top corner cut, its code, name, a line
  on what it does, its version and one fact about it. On hover the cut
  corner fills with the accent and an arrow comes out of it, to say the
  project opens.
-->
<script lang="ts">
  import ArrowUpRight from '@lucide/svelte/icons/arrow-up-right'

  import { hover, parts } from './motion.ts'

  import './presets.css'

  interface Props {
    code: string
    name: string
    text: string
    version: string
    /**
     * One fact, at the foot opposite the version.
     */
    meta: string
  }

  let { code, name, text, version, meta }: Props = $props()
</script>

<article
  class="preset repo"
  {@attach hover((gsap, node) =>
    gsap
      .timeline({ defaults: { duration: 0.4, ease: 'power3.out' } })
      .to(parts(node, 'corner'), { scale: 1 }, 0)
      .to(parts(node, 'arrow'), { autoAlpha: 1, x: 0, y: 0 }, 0.05),
  )}
>
  <span class="corner" data-part="corner" aria-hidden="true"></span>
  <span class="arrow" data-part="arrow" aria-hidden="true">
    <ArrowUpRight size="1em" strokeWidth={2} />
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
    --cut: clamp(1.25rem, 14cqmin, 2rem);
    padding: var(--pad);
    border-radius: 0.5rem;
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
    width: var(--cut);
    height: var(--cut);
    background: var(--accent);
    clip-path: polygon(0 0, 100% 100%, 0 100%);
    transform: scale(0);
    transform-origin: 0 100%;
  }

  .arrow {
    position: absolute;
    top: 0.3rem;
    right: 0.3rem;
    color: var(--accent);
    font-size: 0.875rem;
    opacity: 0;
    visibility: hidden;
    transform: translate(-0.4rem, 0.4rem);
  }

  .name {
    padding-right: var(--cut);
  }

  .text {
    color: var(--on-ink-2);
  }

  .foot {
    display: flex;
    align-items: center;
    justify-content: space-between;
    margin-top: auto;
    padding-top: 0.5rem;
    border-top: 1px solid var(--line);
  }
</style>

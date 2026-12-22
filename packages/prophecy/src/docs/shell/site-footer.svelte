<!--
  @component
  The site footer, a dark sheet under a torn edge in both schemes: the
  site's name and description beside `[[footer.groups]]` columns, then a
  ruled line of fine print with `[footer] note`, a Prophecy credit,
  language switcher and repository links.
-->
<script lang="ts">
  import '../../ui/chrome.css'
  import '../styles/tokens.css'
  import { docsStrings } from '../strings'
  import ForgeIcon from './forge-icon.svelte'
  import { linkAttrs, repoLabel } from './helpers'
  import type {
    DocsFooterConfig,
    DocsLocaleLink,
    DocsRepoConfig,
    DocsSocialLink,
  } from './helpers'
  import LocaleSwitcher from './locale-switcher.svelte'
  import SheetEdge from './sheet-edge.svelte'

  export interface Props {
    readonly siteTitle: string
    readonly siteDescription?: string
    readonly homeHref?: string
    readonly locale?: string
    readonly languages?: readonly DocsLocaleLink[]
    readonly footer?: DocsFooterConfig
    readonly repo?: DocsRepoConfig
    readonly social?: readonly DocsSocialLink[]
  }

  let {
    siteTitle,
    siteDescription,
    homeHref = '/',
    locale,
    languages = [],
    footer,
    repo,
    social = [],
  }: Props = $props()

  const groups = $derived(footer?.groups ?? [])
  const repoName = $derived(
    repo ? repoLabel(repo.url, docsStrings.footer.repository()) : '',
  )
</script>

<footer
  class="p-site-footer p-grain-dark"
  aria-label={docsStrings.footer.label()}
>
  <SheetEdge side="top" />
  <div class="p-sf">
    <div class="p-sf-main">
      <div class="p-sf-about">
        <a href={homeHref} class="p-sf-title">{siteTitle}</a>
        {#if siteDescription}
          <p class="p-sf-desc">{siteDescription}</p>
        {/if}
      </div>
      {#each groups as group (group.title)}
        <nav class="p-sf-group" aria-label={group.title}>
          <p class="p-sf-group-title">{group.title}</p>
          <ul>
            {#each group.links as link (link.href)}
              <li><a {...linkAttrs(link.href)}>{link.label}</a></li>
            {/each}
          </ul>
        </nav>
      {/each}
    </div>
    <div class="p-sf-base">
      {#if footer?.note}
        <span>{footer.note}</span>
      {/if}
      <span class="p-sf-credit">{docsStrings.footer.builtWith()}</span>
      {#if (locale && languages.length > 1) || social.length > 0 || repo}
        <div class="p-sf-tools">
          {#if locale && languages.length > 1}
            <LocaleSwitcher
              {locale}
              {languages}
              placement="top"
              class="p-sf-locale"
            />
          {/if}
          {#if social.length > 0 || repo}
            <span class="p-sf-links">
              {#each social as item (`${item.href}-${item.label}`)}
                <a
                  href={item.href}
                  class="p-sf-repo"
                  target="_blank"
                  rel="noopener noreferrer"
                  aria-label={item.label}
                  title={item.label}
                >
                  <ForgeIcon icon={item.icon} href={item.href} size={15} />
                </a>
              {/each}
              {#if repo}
                <a
                  href={repo.url}
                  class="p-sf-repo"
                  target="_blank"
                  rel="noopener noreferrer"
                  aria-label={repoName}
                  title={repoName}
                >
                  <ForgeIcon href={repo.url} size={15} />
                </a>
              {/if}
            </span>
          {/if}
        </div>
      {/if}
    </div>
  </div>
</footer>

<style>
  /* Under the page's torn edge, past a sliver of the field: the frame's
     width, always on the dark sheet. */
  .p-site-footer {
    color-scheme: dark;
    width: var(--p-sheet-w);
    margin: clamp(0.375rem, 0.6vw, 0.5rem) 0 0 var(--p-sheet-x);
    color: var(--p-fg);
  }

  .p-sf {
    position: relative;
    isolation: isolate;
    background: var(--p-bg);
  }

  .p-sf::before {
    content: '';
    position: absolute;
    inset: 0;
    z-index: -1;
    opacity: var(--p-grain-sheet);
    background-image: var(--p-grain);
    background-size: var(--p-grain-size);
    pointer-events: none;
  }

  .p-sf-main {
    display: grid;
    grid-template-columns: minmax(0, 2fr) repeat(
        var(--p-sf-groups, 3),
        minmax(0, 1fr)
      );
    gap: 2rem;
    padding: 2.5rem clamp(1.25rem, 3vw, 2.25rem) 2rem;
  }

  .p-sf-main:has(> :nth-child(2):last-child) {
    --p-sf-groups: 1;
  }

  .p-sf-main:has(> :nth-child(3):last-child) {
    --p-sf-groups: 2;
  }

  .p-sf-about {
    display: flex;
    flex-direction: column;
    gap: 0.75rem;
    max-width: 22rem;
  }

  .p-sf-title {
    width: fit-content;
    color: var(--p-fg);
    font-family: var(--p-font-display);
    font-size: 1.125rem;
    font-weight: 650;
    letter-spacing: -0.015em;
    text-decoration: none;
  }

  .p-sf-desc {
    margin: 0;
    color: var(--p-body);
    font-size: var(--p-text-sm);
    line-height: 1.6;
    text-wrap: pretty;
  }

  .p-sf-group-title {
    margin: 0 0 0.75rem;
    color: var(--p-fg-muted);
    font-size: var(--p-text-xs);
    font-weight: 600;
    letter-spacing: 0.06em;
    text-transform: uppercase;
  }

  .p-sf-group ul {
    display: grid;
    gap: 0.4rem;
    margin: 0;
    padding: 0;
    list-style: none;
  }

  .p-sf-group a {
    color: var(--p-body);
    font-size: var(--p-text-sm);
    text-decoration: none;
    transition: color var(--p-dur) var(--p-ease);
  }

  .p-sf-group a:hover,
  .p-sf-group a:focus-visible,
  .p-sf-title:hover {
    color: var(--p-fg);
    text-decoration: underline;
    text-underline-offset: 0.2em;
  }

  .p-sf-base {
    display: flex;
    flex-wrap: wrap;
    align-items: center;
    gap: 0.5rem 1.5rem;
    padding: 1.25rem clamp(1.25rem, 3vw, 2.25rem);
    border-top: 1px solid var(--p-border);
    color: var(--p-body);
    font-size: var(--p-text-xs);
  }

  .p-sf-credit {
    margin-left: auto;
  }

  .p-sf-tools {
    display: inline-flex;
    align-items: center;
    gap: 0.875rem;
  }

  :global(.p-sf-locale .p-locale-trigger) {
    height: 1.75rem;
    padding-inline: 0.5rem;
    font-size: var(--p-text-xs);
  }

  .p-sf-links {
    display: inline-flex;
    align-items: center;
    gap: 0.75rem;
  }

  .p-sf-repo {
    display: inline-flex;
    color: var(--p-fg-muted);
    transition: color var(--p-dur) var(--p-ease);
  }

  .p-sf-repo:hover,
  .p-sf-repo:focus-visible {
    color: var(--p-fg);
  }

  @media (width < 1024px) {
    .p-sf-main,
    .p-sf-base {
      padding-inline: var(--p-gutter);
    }
  }

  @media (width < 48rem) {
    .p-sf-main {
      grid-template-columns: minmax(0, 1fr);
      gap: 1.5rem;
    }

    .p-sf-group {
      padding-top: 1.25rem;
      border-top: 1px solid var(--p-border);
    }

    .p-sf-group ul {
      display: flex;
      flex-wrap: wrap;
      gap: 0.5rem 1.25rem;
    }

    .p-sf-credit {
      margin-left: 0;
    }

    .p-sf-tools {
      margin-left: auto;
    }
  }

  /* Leave room for the floating mobile control rail at the bottom of the
     viewport so footer links remain reachable. */
  @media (width < 40rem) {
    .p-sf-base {
      padding-bottom: calc(5.25rem + env(safe-area-inset-bottom));
    }
  }
</style>

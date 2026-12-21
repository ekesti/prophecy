<!--
  @component
  The people behind the bench: a dark punched-ticket slip with side notches
  and a dashed cut line, centering the teammates' square GitHub avatars with
  their display names set large and handles smaller beneath.
-->
<script lang="ts">
  import './presets.css'

  export interface Member {
    name: string
    handle: string
    avatar?: string
    href?: string
  }

  interface _Props {
    label: string
    members: readonly Member[]
    footer?: readonly [string, string]
  }

  let { label, members, footer }: _Props = $props()
</script>

<section class="preset members">
  <header class="head">
    <span class="small heading">{label}</span>
  </header>

  <ul class="avatars">
    {#each members as member (member.handle)}
      <li>
        <svelte:element
          this={member.href ? 'a' : 'div'}
          class={['person', { linked: Boolean(member.href) }]}
          href={member.href}
          target={member.href ? '_blank' : undefined}
          rel={member.href ? 'noreferrer' : undefined}
        >
          {#if member.avatar}
            <img
              class="avatar"
              src={member.avatar}
              alt={member.name}
              loading="lazy"
              decoding="async"
            />
          {:else}
            <span class="badge" aria-hidden="true">
              {member.name.slice(0, 1)}
            </span>
          {/if}
          <span class="display">{member.name}</span>
          <span class="small handle">@{member.handle}</span>
        </svelte:element>
      </li>
    {/each}
  </ul>

  {#if footer}
    <footer class="stub">
      <span class="small">{footer[0]}</span>
      <span class="small">{footer[1]}</span>
    </footer>
  {/if}
</section>

<style>
  /* Dark punched-ticket slip with continuous 1px border around both notches. */
  .members {
    --notch-y: 78%;
    --notch-r: 0.44rem;
    padding: var(--pad);
    border-radius: 0.5rem;
    background:
      radial-gradient(
        circle at 0 var(--notch-y),
        transparent var(--notch-r),
        var(--line) calc(var(--notch-r) + 0.5px),
        var(--line) calc(var(--notch-r) + 1.5px),
        transparent calc(var(--notch-r) + 2px)
      ),
      radial-gradient(
        circle at 100% var(--notch-y),
        transparent var(--notch-r),
        var(--line) calc(var(--notch-r) + 0.5px),
        var(--line) calc(var(--notch-r) + 1.5px),
        transparent calc(var(--notch-r) + 2px)
      ),
      var(--panel);
    box-shadow: inset 0 0 0 1px var(--line);
    color: var(--on-ink);
    mask:
      radial-gradient(
          circle at 0 var(--notch-y),
          transparent calc(var(--notch-r) - 0.5px),
          #000 calc(var(--notch-r) + 0.5px)
        )
        left / 51% 100% no-repeat,
      radial-gradient(
          circle at 100% var(--notch-y),
          transparent calc(var(--notch-r) - 0.5px),
          #000 calc(var(--notch-r) + 0.5px)
        )
        right / 51% 100% no-repeat;
  }

  .head {
    display: flex;
    align-items: center;
    justify-content: space-between;
  }

  .heading {
    text-transform: uppercase;
    letter-spacing: 0.06em;
  }

  .avatars {
    margin-block: auto;
    display: flex;
    align-items: center;
    justify-content: center;
    gap: clamp(0.9rem, 11cqw, 1.85rem);
  }

  .person {
    display: flex;
    flex-direction: column;
    align-items: center;
    gap: 0.25em;
    color: inherit;
    text-decoration: none;
    text-align: center;
  }

  .avatar,
  .badge {
    width: clamp(2.1rem, 34cqmin, 3.3rem);
    height: clamp(2.1rem, 34cqmin, 3.3rem);
    margin-bottom: 0.15em;
    border-radius: 0.25rem;
    transition:
      translate var(--turn),
      box-shadow var(--turn);
  }

  .avatar {
    object-fit: cover;
    background: var(--panel-2);
    box-shadow: 0 0 0 1px var(--line);
  }

  .badge {
    display: grid;
    place-items: center;
    background: var(--panel-2);
    color: var(--on-ink);
    font: 800 1em / 1 var(--grotesk);
    text-transform: uppercase;
  }

  .display {
    font: 800 clamp(0.75rem, 9.5cqmin, 1rem) / 1.05 var(--grotesk);
    font-stretch: 72%;
    letter-spacing: -0.01em;
    color: var(--on-ink);
    transition: color var(--turn);
  }

  .handle {
    font-size: var(--small);
    line-height: 1.1;
  }

  .linked:is(:hover, :focus-visible) .avatar {
    translate: 0 -2px;
    box-shadow: 0 0 0 1.5px var(--paper);
  }

  .linked:is(:hover, :focus-visible) .display {
    color: var(--paper);
  }

  .stub {
    display: flex;
    align-items: center;
    justify-content: space-between;
    padding-top: 0.45em;
    border-top: 1px dashed var(--line);
  }

  @container piece (height < 10rem) {
    .members {
      flex-direction: row;
      align-items: center;
      padding-block: 0;
      gap: 0;
      background: var(--panel);
      mask: none;
    }

    .head {
      height: 68%;
      padding-right: var(--pad);
      border-right: 1px dashed var(--line);
    }

    .stub {
      display: none;
    }

    .avatars {
      flex: 1;
      margin-block: 0;
      min-width: 0;
      justify-content: space-around;
      gap: 0.35rem;
    }

    li {
      min-width: 0;
    }

    .person {
      display: grid;
      grid-template-columns: auto minmax(0, 1fr);
      align-content: center;
      align-items: center;
      min-height: 44px;
      column-gap: 0.45rem;
      row-gap: 0.1rem;
      text-align: left;
    }

    .avatar,
    .badge {
      width: clamp(1.55rem, 64cqh, 2.75rem);
      height: clamp(1.55rem, 64cqh, 2.75rem);
      margin-bottom: 0;
    }

    .display {
      font-size: 1rem;
    }

    .display,
    .handle {
      overflow: hidden;
      text-overflow: ellipsis;
      white-space: nowrap;
    }

    .handle {
      align-self: start;
      font-size: 0.5625rem;
    }
  }

  @container piece (height < 10rem) and (width < 21rem) {
    .head {
      display: none;
    }
  }

  @container piece (height < 10rem) and (width < 17rem) {
    .handle {
      display: none;
    }
  }

  @container piece (height < 10rem) and (width >= 17rem) {
    .avatar,
    .badge {
      grid-row: span 2;
    }

    .display {
      align-self: end;
    }
  }

  @container (width < 8rem) {
    .stub {
      display: none;
    }

    .members {
      background: var(--panel);
      mask: none;
    }
  }
</style>

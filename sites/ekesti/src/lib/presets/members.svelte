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

  interface Props {
    label: string
    members: readonly Member[]
  }

  let { label, members }: Props = $props()
</script>

<section class="preset members">
  <header class="head">
    <span class="small heading">{label}</span>
    <span class="small count tabular"
      >{String(members.length).padStart(2, '0')}</span
    >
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
          <span class="small handle secondary">@{member.handle}</span>
        </svelte:element>
      </li>
    {/each}
  </ul>

  <footer class="stub">
    <span class="small">Ekesti Labs</span>
    <span class="small">@ekesti</span>
  </footer>
</section>

<style>
  /* Dark punched-ticket slip with continuous 1px border around both notches. */
  .members {
    --notch-y: 78%;
    --notch-r: 0.44rem;
    padding: var(--pad) calc(var(--pad) * 1.25);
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

  .count {
    color: var(--accent);
    font-weight: 700;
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
    font-size: clamp(0.5625rem, 5.2cqmin, 0.6875rem);
    line-height: 1.1;
  }

  .linked:is(:hover, :focus-visible) .avatar {
    translate: 0 -2px;
    box-shadow: 0 0 0 1.5px var(--accent);
  }

  .linked:is(:hover, :focus-visible) .display {
    color: var(--accent);
  }

  .stub {
    display: flex;
    align-items: center;
    justify-content: space-between;
    padding-top: 0.45em;
    border-top: 1px dashed var(--line);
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

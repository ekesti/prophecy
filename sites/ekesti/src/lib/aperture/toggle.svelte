<!--
  @component
  The header's control for the index: the film, as an icon.
-->
<script lang="ts">
  interface Props {
    open: boolean
    onclick: () => void
    element?: HTMLButtonElement
  }

  let { open, onclick, element = $bindable() }: Props = $props()
</script>

<button
  class="toggle"
  bind:this={element}
  type="button"
  aria-expanded={open}
  aria-controls="aperture-film"
  {onclick}
>
  <svg viewBox="0 0 20 20" aria-hidden="true">
    <path
      fill-rule="evenodd"
      d="M4 1H16V19H4Z M5.2 2.6H6.6V4.2H5.2Z M5.2 7H6.6V8.6H5.2Z M5.2 11.4H6.6V13H5.2Z M5.2 15.8H6.6V17.4H5.2Z M13.4 2.6H14.8V4.2H13.4Z M13.4 7H14.8V8.6H13.4Z M13.4 11.4H14.8V13H13.4Z M13.4 15.8H14.8V17.4H13.4Z M8 2.6H12V9.2H8Z M8 10.8H12V17.4H8Z"
    />
  </svg>
  <span class="visually-hidden">Frames</span>
</button>

<style>
  .toggle {
    display: grid;
    place-items: center;
    width: 32px;
    height: 32px;
    border: 1.5px solid var(--on-ink-2);
    border-radius: 6px;
    color: var(--on-ink-2);
    transition:
      color 240ms var(--settle),
      background-color 240ms var(--settle),
      border-color 240ms var(--settle);
  }

  svg {
    width: 18px;
    height: 18px;
    fill: currentColor;
  }

  .toggle:hover {
    border-color: var(--paper);
    color: var(--paper);
  }

  .toggle[aria-expanded='true'] {
    border-color: var(--paper);
    background: var(--paper);
    color: var(--slab);
  }
</style>

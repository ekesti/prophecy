<!--
  @component
  The header's control for the index: the film, as an icon.
-->
<script lang="ts">
  import Film from '@lucide/svelte/icons/film'

  interface Props {
    open: boolean
    onclick: () => void
    element?: HTMLButtonElement
  }

  let { open, onclick, element = $bindable() }: Props = $props()
</script>

<button
  class="toggle key"
  bind:this={element}
  type="button"
  aria-expanded={open}
  aria-controls="aperture-film"
  {onclick}
>
  <Film size={18} strokeWidth={1.75} aria-hidden="true" />
  <span class="visually-hidden">Frames</span>
</button>

<style>
  /* A square key, for an icon. */
  .toggle {
    width: 32px;
    padding: 0;
  }
</style>

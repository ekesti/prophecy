import { MediaQuery } from 'svelte/reactivity'

export const desktop_effects = new MediaQuery(
  '(hover: hover) and (pointer: fine) and (min-width: 680px) and (min-height: 580px)',
)

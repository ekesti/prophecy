import { cubicOut } from 'svelte/easing'
import { prefersReducedMotion } from 'svelte/motion'
import { fly } from 'svelte/transition'

const moves = {
  menu: { y: -4, duration: 155 },
  search: { y: -8, duration: 190 },
  drawer: { x: -28, duration: 230 },
  scrim: { duration: 160 },
  page: { y: 5, duration: 220 },
}

export function reveal(
  node: Parameters<typeof fly>[0],
  kind: keyof typeof moves,
) {
  if (prefersReducedMotion.current) return { duration: 0 }
  if (kind === 'drawer') {
    return {
      duration: moves.drawer.duration,
      easing: cubicOut,
      css: (t: number) =>
        `transform: translate3d(${(1 - t) * -100}%, 0, 0)`,
    }
  }
  return fly(node, { ...moves[kind], easing: cubicOut })
}

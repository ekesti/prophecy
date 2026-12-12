import { gsap } from 'gsap'

import { reduced_motion } from './motion.ts'

/**
 * The frame's detail lines: every `[data-roll]` element, each keyed by its
 * attribute's value, so a line is matched with its own slot across frames
 * whatever else changed around it. plate/slot.svelte draws them.
 */
const LINES = '[data-roll]:not(.ghost)'

/**
 * Still copies of the frame's detail lines, taken before they change.
 */
export type Held = Map<string, HTMLElement>

/**
 * Holds the lines under `root` before they change: a still copy of each,
 * left in its slot over the line itself. plate/slot.svelte places the copy
 * at the slot's anchored edge.
 */
export function hold(root: HTMLElement): Held {
  return new Map(
    lines(root).map((element) => {
      const copy = element.cloneNode(true) as HTMLElement
      copy.classList.add('ghost')
      copy.setAttribute('aria-hidden', 'true')
      element.after(copy)
      return [key(element), copy]
    }),
  )
}

/**
 * Rolls the lines over once they have changed: each changed line goes out
 * of its slot one way and its new text comes in from the other, the way the
 * film runs, each a touch after the line before it. Lines that did not
 * change stay put.
 */
export function roll(
  held: Held,
  root: HTMLElement,
  direction: number,
  motion: { duration: number; ease: string },
): gsap.core.Timeline {
  const { leaving, arriving } = pair(held, lines(root))
  // However many lines change, the last starts within 0.12 s of the first.
  const tween = { ...motion, stagger: { amount: 0.12 } }
  const timeline = gsap
    .timeline({
      onComplete: () => {
        drop(leaving)
        gsap.set(arriving, { clearProps: 'transform,opacity,visibility' })
      },
    })
    .to(leaving, { yPercent: -110 * direction, autoAlpha: 0, ...tween }, 0)
    .fromTo(
      arriving,
      { yPercent: 110 * direction, autoAlpha: 0 },
      { yPercent: 0, autoAlpha: 1, ...tween },
      0,
    )
  if (reduced_motion()) {
    timeline.progress(1)
  }
  return timeline
}

/**
 * Lets go of held lines without rolling them, as when a change is called
 * off.
 */
export function release(held: Held): void {
  drop([...held.values()])
}

function lines(root: HTMLElement): HTMLElement[] {
  return [...root.querySelectorAll<HTMLElement>(LINES)]
}

function key(element: HTMLElement): string {
  return element.dataset.roll ?? ''
}

function drop(elements: Iterable<Element>): void {
  for (const element of elements) {
    element.remove()
  }
}

/**
 * Pairs the held lines with the fresh ones by key: the copies of lines that
 * changed leave, and the rest go at once; the fresh lines that changed
 * arrive.
 */
function pair(
  held: Held,
  fresh_lines: HTMLElement[],
): { leaving: HTMLElement[]; arriving: HTMLElement[] } {
  const fresh = new Map(
    fresh_lines.map((element) => [key(element), element]),
  )
  const same = (name: string): boolean =>
    held.get(name)?.textContent === fresh.get(name)?.textContent
  const changed = <T>(entries: Map<string, T>): T[] =>
    [...entries].filter(([name]) => !same(name)).map(([, item]) => item)
  drop([...held].filter(([name]) => same(name)).map(([, copy]) => copy))
  return { leaving: changed(held), arriving: changed(fresh) }
}

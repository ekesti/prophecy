/**
 * Interactions for the presets, run by GSAP. GSAP is fetched on first use,
 * from the same chunk the aperture's controller loads, so the presets add
 * nothing to the first bundle; with reduced motion nothing runs at all.
 */
import type { gsap } from 'gsap'
import type { Attachment } from 'svelte/attachments'
import { on } from 'svelte/events'

export type Gsap = typeof gsap
export type Timeline = gsap.core.Timeline

let loading: Promise<Gsap> | undefined

function load(): Promise<Gsap> {
  loading ??= import('gsap').then((module) => module.gsap)
  return loading
}

function still(): boolean {
  return matchMedia('(prefers-reduced-motion: reduce)').matches
}

/**
 * Runs `setup` on the element once GSAP is in, and its teardown when the
 * element goes.
 */
export function interaction<E extends HTMLElement>(
  setup: (gsap: Gsap, node: E) => (() => void) | undefined,
): Attachment<E> {
  return (node) => {
    if (still()) {
      return
    }
    let gone = false
    let teardown: (() => void) | undefined
    void load().then((gsap) => {
      if (!gone) {
        teardown = setup(gsap, node)
      }
    })
    return () => {
      gone = true
      teardown?.()
    }
  }
}

/**
 * A hover: a paused timeline, played as the pointer or focus comes in and
 * reversed as it leaves, a little quicker, so it turns at any point.
 */
export function hover<E extends HTMLElement>(
  build: (gsap: Gsap, node: E) => Timeline,
): Attachment<E> {
  return interaction<E>((gsap, node) => {
    const timeline = build(gsap, node).pause()
    const play = (): void => {
      timeline.timeScale(1).play()
    }
    const back = (): void => {
      timeline.timeScale(1.5).reverse()
    }
    const offs = [
      on(node, 'pointerenter', play),
      on(node, 'pointerleave', back),
      on(node, 'focusin', play),
      on(node, 'focusout', back),
    ]
    return () => {
      for (const off of offs) {
        off()
      }
      timeline.kill()
    }
  })
}

/**
 * A replay: on each pointer or focus entry, the timeline plays from the
 * start, for moves that run once rather than hold. It must end where the
 * element rests: it is built at its end, so its start is never shown until
 * it plays.
 */
export function replay<E extends HTMLElement>(
  build: (gsap: Gsap, node: E) => Timeline,
): Attachment<E> {
  return interaction<E>((gsap, node) => {
    const timeline = build(gsap, node).progress(1).pause()
    const play = (): void => {
      timeline.restart()
    }
    const offs = [on(node, 'pointerenter', play), on(node, 'focusin', play)]
    return () => {
      for (const off of offs) {
        off()
      }
      timeline.kill()
    }
  })
}

/**
 * A colour token as the element resolves it, for GSAP to tween to.
 */
export function tone(node: HTMLElement, token: string): string {
  return getComputedStyle(node).getPropertyValue(`--${token}`).trim()
}

/**
 * The element's own parts marked `data-part="name"`.
 */
export function parts(node: HTMLElement, name: string): HTMLElement[] {
  return [...node.querySelectorAll<HTMLElement>(`[data-part="${name}"]`)]
}

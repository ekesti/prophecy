import type { Attachment } from 'svelte/attachments'
import { sineInOut } from 'svelte/easing'
import { on } from 'svelte/events'

const centre = { pan: 0, tilt: 0 }

export const parallax: Attachment<SVGSVGElement> = (art) => {
  const reel = art.closest<HTMLElement>('.reel')
  let position = centre
  let target = centre
  let animation = 0

  function place(next: typeof centre): void {
    position = next
    art.style.setProperty('--pan', String(next.pan))
    art.style.setProperty('--tilt', String(next.tilt))
  }

  function blend(duration: number): void {
    cancelAnimationFrame(animation)
    const from = position
    let start: number | undefined
    function step(now: number): void {
      start ??= now
      const elapsed = now - start
      const progress = sineInOut(Math.min(1, elapsed / duration))
      place({
        pan: from.pan + (target.pan - from.pan) * progress,
        tilt: from.tilt + (target.tilt - from.tilt) * progress,
      })
      animation = elapsed < duration ? requestAnimationFrame(step) : 0
    }
    animation = requestAnimationFrame(step)
  }

  function active(): boolean {
    return !reel?.inert && !document.hidden && document.hasFocus()
  }

  function track(event: PointerEvent): void {
    if (event.pointerType === 'touch' || !active()) {
      return
    }
    const entering = target === centre
    target = {
      pan: (2 * event.clientX) / window.innerWidth - 1,
      tilt: event.clientY / window.innerHeight - 0.5,
    }
    if (entering) {
      blend(180)
    } else if (!animation) {
      place(target)
    }
  }

  function release(): void {
    if (target !== centre) {
      target = centre
      blend(280)
    }
  }

  const off = [
    on(window, 'pointermove', track, { capture: true }),
    on(document.documentElement, 'pointerenter', track),
    on(document.documentElement, 'pointerleave', release),
    on(window, 'blur', release),
    on(document, 'visibilitychange', release),
  ]
  return () => {
    cancelAnimationFrame(animation)
    art.style.removeProperty('--pan')
    art.style.removeProperty('--tilt')
    for (const remove of off) {
      remove()
    }
  }
}

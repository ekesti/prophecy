import type { gsap } from 'gsap'

/**
 * Six-beat closed call-and-response cycle for the root K area: alternates
 * strictly between the outer pair (lines 0 + 3) and the inner pair (lines 1 +
 * 2), keeping half the slogan anchored on every beat while preserving a
 * clean diagonal taper along the K's chevron edge.
 */
export const SLOGANS: readonly (readonly [
  string,
  string,
  string,
  string,
])[] = [
  ['Considered', 'Stillness', 'Dwells', 'Here'],
  ['Welcoming', 'Stillness', 'Dwells', 'Near'],
  ['Welcoming', 'Daylight', 'Glows', 'Near'],
  ['Wandering', 'Daylight', 'Glows', 'Calm'],
  ['Wandering', 'Presence', 'Lingers', 'Calm'],
  ['Considered', 'Presence', 'Lingers', 'Here'],
]

export interface WipeState {
  text: string
  /**
   * Invisible sizing ghost matching the incoming word so the rect-erase
   * block never snaps in width at the midpoint swap.
   */
  hold: string
}

export interface RewriteState {
  before: string
  active: string
  after: string
}

export interface SloganView {
  wipe: WipeState
  rewrite: RewriteState
  slide: string
  curtain: string
}

const GLYPHS = 'ABCDEFGHIJKLMNOPQRSTUVWXYZ'
const INITIAL_HOLD = 2.4
const CYCLE_HOLD = 3.0
const CUE_LEAD = 0.22
const PAIR_ECHO = 0.28

export function initial_view(): SloganView {
  const [[l0, l1, l2, l3]] = SLOGANS
  return {
    wipe: { text: l0, hold: '' },
    rewrite: { before: l1, active: '', after: '' },
    slide: l2,
    curtain: l3,
  }
}

function pick_glyph(target: string, head: number, raw: number): string {
  if (!target || raw - head >= 0.52) {
    return target
  }
  const index = (head * 7 + Math.floor(raw * 6)) % GLYPHS.length
  return GLYPHS[index]
}

function rewrite_slice(
  from: string,
  to: string,
  progress: number,
): RewriteState {
  if (progress <= 0) {
    return { before: from, active: '', after: '' }
  }
  if (progress >= 1) {
    return { before: to, active: '', after: '' }
  }
  const span = Math.max(from.length, to.length)
  const raw = progress * span
  const head = Math.min(span - 1, Math.floor(raw))
  return {
    before: to.slice(0, head),
    active: pick_glyph(to[head] ?? '', head, raw),
    after: from.slice(head + 1),
  }
}

/**
 * Brief vermilion margin tick riding the register rail right before a line
 * mutates.
 */
function add_cue(
  timeline: gsap.core.Timeline,
  root: HTMLElement,
  line: number,
  at: number,
  span: number,
): void {
  const cue = root.querySelector<HTMLElement>(`[data-cue="${line}"]`)
  if (!cue) {
    return
  }
  timeline
    .set(cue, { transformOrigin: '50% 0%', scaleY: 0, opacity: 1 }, at)
    .to(cue, { scaleY: 1, duration: 0.28, ease: 'expo.out' }, at)
    .set(cue, { transformOrigin: '50% 100%' }, at + span)
    .to(
      cue,
      { scaleY: 0, opacity: 0, duration: 0.34, ease: 'expo.in' },
      at + span,
    )
}

/**
 * Line 0: solid ink rectangle sweeps left-to-right across the max width of
 * both words (zero midpoint snap), swaps cleanly underneath, and clears
 * right.
 */
function add_wipe(
  timeline: gsap.core.Timeline,
  root: HTMLElement,
  from: string,
  to: string,
  offset: number,
  set_wipe: (state: WipeState) => void,
): void {
  const rect = root.querySelector<HTMLElement>('.wipe-rect')
  if (!rect || from === to) {
    return
  }
  add_cue(timeline, root, 0, offset, 0.92)
  const start = offset + CUE_LEAD
  timeline
    .call(
      () => {
        set_wipe({ text: from, hold: to })
      },
      [],
      start,
    )
    .set(rect, { transformOrigin: '0% 50%', scaleX: 0, opacity: 1 }, start)
    .to(rect, { scaleX: 1, duration: 0.44, ease: 'expo.inOut' }, start)
    .call(
      () => {
        set_wipe({ text: to, hold: from })
      },
      [],
      start + 0.46,
    )
    .set(rect, { transformOrigin: '100% 50%' }, start + 0.52)
    .to(
      rect,
      {
        scaleX: 0,
        duration: 0.52,
        ease: 'expo.out',
        onComplete: () => {
          rect.style.opacity = '0'
          set_wipe({ text: to, hold: '' })
        },
      },
      start + 0.52,
    )
}

/**
 * Line 1: crisp character-by-character rewrite sweep with a
 * vermilion-underlined active cursor head settling briskly onto the new
 * word.
 */
function add_rewrite(
  timeline: gsap.core.Timeline,
  root: HTMLElement,
  from: string,
  to: string,
  offset: number,
  set_rewrite: (state: RewriteState) => void,
): void {
  if (from === to) {
    return
  }
  add_cue(timeline, root, 1, offset, 0.84)
  const proxy = { p: 0 }
  timeline.to(
    proxy,
    {
      p: 1,
      duration: 0.86,
      ease: 'expo.inOut',
      onUpdate: () => {
        set_rewrite(rewrite_slice(from, to, proxy.p))
      },
      onComplete: () => {
        set_rewrite({ before: to, active: '', after: '' })
      },
    },
    offset + CUE_LEAD,
  )
}

/**
 * Line 2: clean sequential masked vertical slide — clears upward out of the
 * mask before swapping text while hidden, then glides smoothly up from
 * below with zero overlap or flush flash.
 */
function add_slide(
  timeline: gsap.core.Timeline,
  root: HTMLElement,
  from: string,
  to: string,
  offset: number,
  set_slide: (word: string) => void,
): void {
  const text = root.querySelector<HTMLElement>('.slide-text')
  if (!text || from === to) {
    return
  }
  add_cue(timeline, root, 2, offset, 0.84)
  const start = offset + CUE_LEAD
  timeline
    .to(
      text,
      { yPercent: -118, opacity: 0, duration: 0.34, ease: 'expo.in' },
      start,
    )
    .call(
      () => {
        set_slide(to)
      },
      [],
      start + 0.36,
    )
    .set(text, { yPercent: 118, opacity: 0 }, start + 0.36)
    .to(
      text,
      {
        yPercent: 0,
        opacity: 1,
        duration: 0.58,
        ease: 'expo.out',
        clearProps: 'transform,opacity',
      },
      start + 0.39,
    )
}

/**
 * Line 3: proportional horizontal curtain wipe out to the right, then
 * smoothly unveiled from the left onto the vermilion apex word.
 */
function add_curtain(
  timeline: gsap.core.Timeline,
  root: HTMLElement,
  from: string,
  to: string,
  offset: number,
  set_curtain: (word: string) => void,
): void {
  const text = root.querySelector<HTMLElement>('.curtain-text')
  if (!text || from === to) {
    return
  }
  add_cue(timeline, root, 3, offset, 0.88)
  const start = offset + CUE_LEAD
  timeline
    .to(
      text,
      {
        clipPath: 'inset(0% 0% 0% 100%)',
        xPercent: 12,
        opacity: 0,
        duration: 0.34,
        ease: 'expo.in',
      },
      start,
    )
    .call(
      () => {
        set_curtain(to)
      },
      [],
      start + 0.36,
    )
    .set(
      text,
      { clipPath: 'inset(0% 100% 0% 0%)', xPercent: -12, opacity: 0 },
      start + 0.36,
    )
    .to(
      text,
      {
        clipPath: 'inset(0% 0% 0% 0%)',
        xPercent: 0,
        opacity: 1,
        duration: 0.6,
        ease: 'expo.out',
        clearProps: 'clipPath,transform,opacity',
      },
      start + 0.39,
    )
}

/**
 * Cycles through `SLOGANS` with GSAP in alternating outer/inner
 * call-and-response pairs, preceded by a quiet vermilion margin cue along
 * the register rail. Lazy-loads GSAP and stays static under reduced
 * motion.
 */
export function loop_slogans(
  root: HTMLElement,
  commit: (view: SloganView) => void,
): () => void {
  if (matchMedia('(prefers-reduced-motion: reduce)').matches) {
    return () => undefined
  }
  let gone = false
  let active: gsap.core.Timeline | undefined
  let index = 0
  const view = initial_view()

  function emit(): void {
    commit({ ...view })
  }

  function schedule(engine: typeof gsap, delay: number): void {
    if (gone) {
      return
    }
    const next = (index + 1) % SLOGANS.length
    const from = SLOGANS[index]
    const to = SLOGANS[next]
    active = engine.timeline({
      delay,
      onComplete: () => {
        index = next
        schedule(engine, CYCLE_HOLD)
      },
    })
    add_wipe(active, root, from[0], to[0], 0, (wipe) => {
      view.wipe = wipe
      emit()
    })
    add_rewrite(active, root, from[1], to[1], 0, (rewrite) => {
      view.rewrite = rewrite
      emit()
    })
    add_slide(active, root, from[2], to[2], PAIR_ECHO, (slide) => {
      view.slide = slide
      emit()
    })
    add_curtain(active, root, from[3], to[3], PAIR_ECHO, (curtain) => {
      view.curtain = curtain
      emit()
    })
  }

  void import('gsap').then(({ gsap: engine }) => {
    schedule(engine, INITIAL_HOLD)
  })

  return () => {
    gone = true
    active?.kill()
  }
}

import { type Snippet, createContext } from 'svelte'

import type { Preset } from '#lib/presets/index.ts'

import type { Axis, Node, Rect } from './around/canvas.ts'
import type { Frame } from './frames/frames.ts'
import type { View } from './motion/camera.ts'

export type CanvasLayout = Record<
  'above' | 'below' | 'left' | 'right',
  { axis: Axis; lines: number; nodes: readonly Node[] }
>

/**
 * Declarative layout and preset content for the built-in justified
 * step-back canvas (`around/around.svelte`).
 */
export interface CanvasSpec {
  layout: CanvasLayout
  medium?: CanvasLayout
  compact?: CanvasLayout
  short?: CanvasLayout
  pieces: Readonly<Record<string, Preset>>
}

/**
 * Props passed to a route's custom K-area snippet.
 */
export interface KContext {
  frame: Frame
  /**
   * The plate sits at the gate (not stepped back and not in the film
   * index).
   */
  active: boolean
  open: boolean
  back: boolean
  /**
   * Toggle between the gate view and the stepped-back overview canvas.
   */
  zoom: () => void
}

/**
 * Props passed to a route's custom left-E (lead) snippet.
 */
export interface LeadContext {
  frame: Frame
  active: boolean
}

/**
 * Props passed to a route's custom expanded (step-back) view snippet.
 */
export interface ExpandedContext {
  /**
   * Interactive when stepped back without the film index open.
   */
  shown: boolean
  /**
   * Reveal progress from 0 (hidden at gate) to 1 (fully revealed stepped
   * back).
   */
  progress: number
  /**
   * The stepped-back plate rectangle in canvas coordinates.
   */
  plate: Rect
  /**
   * Header/footer band height at gate scale.
   */
  band: number
  width: number
  height: number
}

/**
 * Route-owned overrides for the aperture's named regions. Any omitted
 * region falls back to the aperture's default renderer for the active
 * frame.
 */
export interface AreaOverrides {
  /**
   * Route section key (e.g. `''`, `'projects'`, `'writing'`). Matched
   * against the currently displayed frame so overrides never bleed across
   * film glides.
   */
  section: string
  /**
   * Custom K area (paper, 128 × 136 plate units).
   */
  k?: Snippet<[KContext]>
  /**
   * Custom first-E cutout (ink, 112 × 136 plate units).
   */
  lead?: Snippet<[LeadContext]>
  /**
   * Custom expanded (step-back) view around the plate. Takes precedence
   * over `canvas` when both are provided.
   */
  expanded?: Snippet<[ExpandedContext]>
  /**
   * Declarative justified preset canvas for the expanded (step-back) view.
   * Pass `null` to explicitly clear the default canvas on a route.
   */
  canvas?: CanvasSpec | null
}

/**
 * Request-scoped reactive registry (created in `aperture.svelte` via Svelte
 * 5 `createContext`) allowing any route `+page.svelte` to declaratively
 * supply snippets for the K area, left-E cutout, and expanded step-back
 * view.
 *
 * Updates happen synchronously during component init so SSR/prerendering
 * emits the exact route regions on the first pass with zero hydration
 * mismatch.
 */
export class ApertureSurface {
  view = $state<View>('gate')
  section = $state<string | undefined>(undefined)
  k = $state.raw<Snippet<[KContext]> | undefined>(undefined)
  lead = $state.raw<Snippet<[LeadContext]> | undefined>(undefined)
  expanded = $state.raw<Snippet<[ExpandedContext]> | undefined>(undefined)
  canvas = $state.raw<CanvasSpec | null | undefined>(undefined)

  #owner: symbol | undefined

  claim(owner: symbol, next: AreaOverrides): void {
    this.#owner = owner
    this.section = next.section
    this.k = next.k
    this.lead = next.lead
    this.expanded = next.expanded
    this.canvas = next.canvas
  }

  release(owner: symbol): void {
    if (this.#owner !== owner) {
      return
    }
    this.#owner = undefined
    this.section = undefined
    this.k = undefined
    this.lead = undefined
    this.expanded = undefined
    this.canvas = undefined
  }
}

const [get_aperture_surface, set_aperture_surface] =
  createContext<ApertureSurface>()

export function create_surface(): ApertureSurface {
  const surface = new ApertureSurface()
  set_aperture_surface(surface)
  return surface
}

export function use_surface(): ApertureSurface {
  return get_aperture_surface()
}

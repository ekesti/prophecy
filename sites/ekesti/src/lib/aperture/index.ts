export { default as Aperture } from './aperture.svelte'
export { default as Areas } from './areas.svelte'
export type {
  AreaOverrides,
  CanvasSpec,
  ExpandedContext,
  KContext,
  LeadContext,
} from './surface.svelte.ts'
export {
  frame_in,
  section_of,
  type Frame,
  type FrameData,
  type Leaders,
  type Neighbour,
  type Scene,
} from './frames/frames.ts'
export { frame_of, project } from './frames/projector.ts'
export { default as Page } from './plate/page.svelte'
export { default as Slot } from './plate/slot.svelte'

export { default as Aperture } from './aperture.svelte'
export { default as Areas } from './areas.svelte'
export type {
  AreaOverrides,
  CanvasSpec,
  ExpandedContext,
  KContext,
  LeadContext,
} from './surface.svelte'
export {
  frame_in,
  section_of,
  type Frame,
  type FrameData,
  type Leaders,
  type Neighbour,
  type Scene,
} from './frames/frames'
export { frame_of, project } from './frames/projector'
export { default as Page } from './plate/page.svelte'
export { default as Slot } from './plate/slot.svelte'

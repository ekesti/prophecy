/**
 * The presets: Ekesti's set of composable blocks, each carrying one kind of
 * content (a project, an essay, a principle, a release's notes), in its own
 * material and boundary, with an interaction that serves that job. Each is
 * a component that fills whatever box it is given; `Preset` names one with
 * its props, for a layout to place and `preset.svelte` to draw.
 */
import type { ComponentProps } from 'svelte'

import Call from './call.svelte'
import Command from './command.svelte'
import Definition from './definition.svelte'
import Essay from './essay.svelte'
import Geometry from './geometry.svelte'
import Index from './index.svelte'
import Marquee from './marquee.svelte'
import Members from './members.svelte'
import Photo from './photo.svelte'
import Portal from './portal.svelte'
import Principle from './principle.svelte'
import Release from './release.svelte'
import Repo from './repo.svelte'
import Stars from './stars.svelte'
import Timeline from './timeline.svelte'

export const PRESETS = {
  call: Call,
  command: Command,
  definition: Definition,
  essay: Essay,
  geometry: Geometry,
  index: Index,
  marquee: Marquee,
  members: Members,
  photo: Photo,
  portal: Portal,
  principle: Principle,
  release: Release,
  repo: Repo,
  stars: Stars,
  timeline: Timeline,
} as const

export interface Member {
  name: string
  handle: string
  avatar?: string
  href?: string
}

export type PresetName = keyof typeof PRESETS

/**
 * A preset by name, with its props.
 */
export type Preset = {
  [Name in PresetName]: { preset: Name } & ComponentProps<
    (typeof PRESETS)[Name]
  >
}[PresetName]

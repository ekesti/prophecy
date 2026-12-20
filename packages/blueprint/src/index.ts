import type { Component } from 'svelte'

import BlueprintComponent from './blueprint.svelte'
import {
  MARGIN,
  UNIT,
  facing,
  isoPoint,
  planBlueprint,
  route,
  roundedPath,
  sidePoint,
} from './plan.ts'
import ShotComponent from './shot.svelte'
import type { BlueprintProps, ShotProps } from './types.ts'

export const Blueprint: Component<BlueprintProps> = BlueprintComponent
export const Shot: Component<ShotProps> = ShotComponent

export {
  MARGIN,
  UNIT,
  facing,
  isoPoint,
  planBlueprint,
  route,
  roundedPath,
  sidePoint,
}

export type {
  Blueprint as BlueprintPlan,
  BlueprintSpec,
  DimSpec,
  Fill,
  LinkSpec,
  MarkSpec,
  NoteSpec,
  PartSpec,
  PlannedDim,
  PlannedLink,
  PlannedMark,
  PlannedNote,
  PlannedPart,
  Point,
  Rect,
  Side,
} from './plan.ts'
export type {
  BlueprintLabels,
  BlueprintProps,
  ShotNote,
  ShotProps,
} from './types.ts'

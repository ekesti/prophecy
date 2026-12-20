import type {
  DimSpec,
  LinkSpec,
  MarkSpec,
  NoteSpec,
  PartSpec,
  Point,
} from './plan.ts'

export interface BlueprintLabels {
  readonly expand?: string
  readonly dialog?: string
  readonly close?: string
}

export interface BlueprintProps {
  readonly grid?: Point
  readonly projection?: 'plan' | 'iso'
  readonly origin?: Point
  readonly parts?: readonly PartSpec[]
  readonly wires?: readonly LinkSpec[]
  readonly dims?: readonly DimSpec[]
  readonly notes?: readonly NoteSpec[]
  readonly marks?: readonly MarkSpec[]
  /**
   * What the drawing shows, for screen readers.
   */
  readonly label?: string
  readonly labels?: BlueprintLabels
  readonly class?: string
}

export interface ShotNote {
  readonly at: readonly [number, number]
  readonly text: string
  readonly n?: number | string
}

export interface ShotProps {
  readonly src?: string
  readonly alt?: string
  readonly label?: string
  readonly defaultAlt?: string
  readonly ratio?: string
  readonly notes?: readonly ShotNote[]
  readonly class?: string
}

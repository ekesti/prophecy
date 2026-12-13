import type { Preset } from '#lib/presets/index.ts'

import { PHOTOS } from '../backdrop/scenes.ts'
import type { CanvasSpec } from '../surface.svelte.ts'
import type { Axis, Node } from './canvas.ts'

/**
 * The pieces around the plate, each a preset with its content and a job:
 * the projects, the line they stand on and the writing above, the news, a
 * release, the principles and how to start below, a project and the call to
 * join at the sides. All the text is numbered placeholders, to be written
 * later.
 */
export const PIECES: Record<string, Preset> = {
  project1: {
    preset: 'repo',
    code: 'CODE01',
    name: 'NAME06',
    text: 'TEXT01',
    version: 'VERSION01',
    meta: 'META01',
  },
  project2: {
    preset: 'repo',
    code: 'CODE04',
    name: 'NAME08',
    text: 'TEXT13',
    version: 'VERSION02',
    meta: 'META02',
  },
  photo: { preset: 'photo', photo: PHOTOS.forest, caption: 'CAPTION03' },
  line: { preset: 'marquee', line: 'LINE01', credit: 'ATTR01' },
  essay: {
    preset: 'essay',
    kicker: 'KICKER01',
    title: 'HEADLINE01',
    standfirst: 'STANDFIRST01',
    byline: 'BYLINE01',
    read: 'READ01',
  },
  links: {
    preset: 'index',
    label: 'LABEL08',
    links: ['LINK01', 'LINK02', 'LINK03', 'LINK04'],
  },
  news: {
    preset: 'timeline',
    label: 'LABEL09',
    entries: [
      ['DATE14', 'TITLE04'],
      ['DATE15', 'TITLE05'],
      ['DATE16', 'TITLE06'],
      ['DATE17', 'TITLE07'],
    ],
  },
  release: {
    preset: 'release',
    project: 'NAME07',
    version: 'VERSION03',
    title: 'HEADLINE02',
    changes: [
      { kind: 'KIND01', text: 'CHANGE01' },
      { kind: 'KIND02', text: 'CHANGE02' },
      { kind: 'KIND03', text: 'CHANGE03' },
    ],
  },
  principle: {
    preset: 'principle',
    ordinal: '01',
    statement: 'PRINCIPLE01',
    gloss: 'GLOSS01',
  },
  definition: {
    preset: 'definition',
    word: 'WORD02',
    said: 'SAID01',
    kind: 'KIND04',
    senses: ['SENSE01', 'SENSE02', 'SENSE03'],
  },
  install: {
    preset: 'command',
    label: 'LABEL16',
    command: 'COMMAND01',
    copied: 'COPIED01',
  },
  join: { preset: 'call', name: 'CALL01', text: 'TEXT12' },
}

/**
 * Where each piece goes, region by region, in order: the lines above the
 * plate and below it run across the whole screen; the columns at its sides
 * run its height. Proportions are width over height.
 */
export const LAYOUT: Record<
  'above' | 'below' | 'left' | 'right',
  { axis: Axis; lines: number; nodes: readonly Node[] }
> = {
  above: {
    axis: 'row',
    lines: 1,
    nodes: [
      { id: 'project1', aspect: 1.3 },
      { id: 'photo', aspect: 0.8 },
      { id: 'line', aspect: 2 },
      { id: 'essay', aspect: 1.45 },
      { id: 'links', aspect: 0.95 },
    ],
  },
  below: {
    axis: 'row',
    lines: 1,
    nodes: [
      { id: 'news', aspect: 1.4 },
      { id: 'release', aspect: 1.25 },
      { id: 'principle', aspect: 1.3 },
      { id: 'definition', aspect: 1.2 },
      { id: 'install', aspect: 1.35 },
    ],
  },
  left: {
    axis: 'column',
    lines: 1,
    nodes: [{ id: 'project2', aspect: 0.55 }],
  },
  right: {
    axis: 'column',
    lines: 1,
    nodes: [{ id: 'join', aspect: 0.55 }],
  },
}

/**
 * Default showcase canvas spec supplied by the aperture layout unless a
 * route provides its own `canvas` or `expanded` snippet via `<Areas>`.
 */
export const DEFAULT_CANVAS: CanvasSpec = {
  layout: LAYOUT,
  compact: {
    above: {
      axis: 'column',
      lines: 1,
      nodes: [
        {
          aspect: 2,
          stack: [
            { id: 'project1', aspect: 1.4 },
            { id: 'photo', aspect: 1 },
          ],
        },
        { id: 'line', aspect: 4.1 },
      ],
    },
    below: {
      axis: 'column',
      lines: 1,
      nodes: [
        {
          aspect: 2,
          stack: [
            { id: 'essay', aspect: 1.25 },
            { id: 'release', aspect: 1.4 },
          ],
        },
        { id: 'install', aspect: 4.1 },
      ],
    },
    left: { axis: 'column', lines: 1, nodes: [] },
    right: { axis: 'column', lines: 1, nodes: [] },
  },
  short: {
    above: {
      axis: 'row',
      lines: 1,
      nodes: [
        { id: 'photo', aspect: 1 },
        { id: 'line', aspect: 2 },
      ],
    },
    below: {
      axis: 'row',
      lines: 1,
      nodes: [
        { id: 'definition', aspect: 1.2 },
        { id: 'install', aspect: 1.4 },
      ],
    },
    left: { axis: 'column', lines: 1, nodes: [] },
    right: { axis: 'column', lines: 1, nodes: [] },
  },
  pieces: PIECES,
}

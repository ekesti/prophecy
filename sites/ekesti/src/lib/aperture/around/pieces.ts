import type { Axis, Node } from './canvas.ts'

/**
 * A piece of the canvas around the plate, by kind. Each kind is a material
 * from the references: a dark panel, a paper slip, a treated picture, a
 * spot-colour slab, type on the ground. All the text is numbered
 * placeholders, to be written later.
 */
export type Piece =
  | {
      kind: 'project'
      code: string
      label: string
      name: string
      text: string
      version: string
    }
  | { kind: 'field'; scene: 'forest' | 'dusk'; caption: string }
  | { kind: 'line'; line: string; credit: string }
  | { kind: 'figure'; value: string; label: string; live?: boolean }
  | { kind: 'stamp'; top: string; word: string }
  | {
      kind: 'ticket'
      code: string
      label: string
      name: string
      specs: readonly (readonly [string, string])[]
      serial: string
    }
  | { kind: 'links'; label: string; links: readonly string[] }
  | {
      kind: 'dispatch'
      label: string
      entries: readonly (readonly [string, string])[]
    }
  | { kind: 'call'; name: string; text: string }
  | {
      kind: 'readout'
      label: string
      pairs: readonly (readonly [string, string])[]
    }
  | {
      kind: 'board'
      label: string
      rows: readonly (readonly [string, string])[]
    }
  | { kind: 'script'; code: string; lines: number }
  | { kind: 'swatch'; label: string; inks: readonly string[] }

export const PIECES: Record<string, Piece> = {
  project1: {
    kind: 'project',
    code: 'CODE01',
    label: 'LABEL06',
    name: 'NAME06',
    text: 'TEXT01',
    version: 'VERSION01',
  },
  figure1: { kind: 'figure', value: '04', label: 'LABEL07', live: true },
  stamp1: { kind: 'stamp', top: 'STAMP01', word: 'STAMP02' },
  field1: { kind: 'field', scene: 'forest', caption: 'CAPTION03' },
  line1: { kind: 'line', line: 'LINE01', credit: 'ATTR01' },
  readout1: {
    kind: 'readout',
    label: 'LABEL10',
    pairs: [
      ['TERM16', 'VALUE16'],
      ['TERM17', 'VALUE17'],
      ['TERM18', 'VALUE18'],
      ['TERM19', 'VALUE19'],
    ],
  },
  script1: { kind: 'script', code: 'CODE03', lines: 5 },
  links1: {
    kind: 'links',
    label: 'LABEL08',
    links: ['LINK01', 'LINK02', 'LINK03', 'LINK04'],
  },
  ticket1: {
    kind: 'ticket',
    code: 'CODE02',
    label: 'TICKET01',
    name: 'NAME07',
    specs: [
      ['TERM13', 'VALUE13'],
      ['TERM14', 'VALUE14'],
      ['TERM15', 'VALUE15'],
    ],
    serial: 'SERIAL01',
  },
  dispatch1: {
    kind: 'dispatch',
    label: 'LABEL09',
    entries: [
      ['DATE14', 'TITLE04'],
      ['DATE15', 'TITLE05'],
      ['DATE16', 'TITLE06'],
      ['DATE17', 'TITLE07'],
    ],
  },
  field2: { kind: 'field', scene: 'dusk', caption: 'CAPTION04' },
  board1: {
    kind: 'board',
    label: 'LABEL11',
    rows: [
      ['ENTRY05', 'STATE05'],
      ['ENTRY06', 'STATE06'],
      ['ENTRY07', 'STATE07'],
      ['ENTRY08', 'STATE08'],
    ],
  },
  call1: { kind: 'call', name: 'CALL01', text: 'TEXT12' },
  project2: {
    kind: 'project',
    code: 'CODE04',
    label: 'LABEL12',
    name: 'NAME08',
    text: 'TEXT13',
    version: 'VERSION02',
  },
  readout2: {
    kind: 'readout',
    label: 'LABEL13',
    pairs: [
      ['TERM20', 'VALUE20'],
      ['TERM21', 'VALUE21'],
      ['TERM22', 'VALUE22'],
    ],
  },
  script2: { kind: 'script', code: 'CODE05', lines: 7 },
  figure2: { kind: 'figure', value: '12', label: 'LABEL14' },
  swatch1: {
    kind: 'swatch',
    label: 'LABEL15',
    inks: ['INK01', 'INK02', 'INK03'],
  },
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
      { id: 'project1', aspect: 1.35 },
      {
        aspect: 0.72,
        stack: [
          { id: 'figure1', aspect: 1.2 },
          { id: 'stamp1', aspect: 1.2 },
        ],
      },
      { id: 'field1', aspect: 0.8 },
      { id: 'line1', aspect: 2.1 },
      {
        aspect: 1.25,
        stack: [
          { id: 'readout1', aspect: 2.2 },
          { id: 'script1', aspect: 3.2 },
        ],
      },
      { id: 'links1', aspect: 0.95 },
    ],
  },
  below: {
    axis: 'row',
    lines: 1,
    nodes: [
      { id: 'ticket1', aspect: 1.6 },
      { id: 'dispatch1', aspect: 1.3 },
      { id: 'field2', aspect: 0.75 },
      { id: 'board1', aspect: 1.05 },
      {
        aspect: 0.95,
        stack: [
          { id: 'call1', aspect: 1.6 },
          { id: 'figure2', aspect: 1.9 },
        ],
      },
      { id: 'project2', aspect: 1.35 },
    ],
  },
  left: {
    axis: 'column',
    lines: 1,
    nodes: [
      { id: 'readout2', aspect: 1.25 },
      { id: 'script2', aspect: 1.5 },
    ],
  },
  right: {
    axis: 'column',
    lines: 1,
    nodes: [{ id: 'swatch1', aspect: 0.55 }],
  },
}

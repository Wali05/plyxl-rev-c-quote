import { CHANGE_IDS, type ChangeId, type Choices } from './pricing'

export type LineId = 'metal' | 'machining' | 'tooling'

export interface Change {
  id: ChangeId
  number: number
  title: string
  /** What is different on the drawing. */
  detail: string
  cost: string
  costNote: string
  tooling: string
  toolingNote: string
  /** Cost lines this change moves. */
  lines: readonly LineId[]
}

export const CHANGES: readonly Change[] = [
  {
    id: 'flange',
    number: 1,
    title: 'Thicker flange',
    detail: '0.3 lb more A356 aluminum',
    cost: '+$0.855',
    costNote: 'metal',
    tooling: 'New pattern and core box',
    toolingNote: '$8,400 covers 1 and 2',
    lines: ['metal', 'tooling'],
  },
  {
    id: 'boss',
    number: 2,
    title: 'Outlet boss moved 0.40 in',
    detail: 'Same metal, same machining',
    cost: '$0',
    costNote: 'per piece',
    tooling: 'New pattern and core box',
    toolingNote: '$8,400 covers 1 and 2',
    lines: ['tooling'],
  },
  {
    id: 'groove',
    number: 3,
    title: 'O-ring groove added',
    detail: 'Cut on the mill after casting',
    cost: '+$1.20',
    costNote: 'machining',
    tooling: 'Reuses last year’s',
    toolingNote: 'pattern and core box',
    lines: ['machining'],
  },
  {
    id: 'note',
    number: 4,
    title: 'Drawing note reworded',
    detail: '“Break” instead of “remove”',
    cost: '$0',
    costNote: 'per piece',
    tooling: 'No effect',
    toolingNote: 'words only',
    lines: [],
  },
]

export const changesOnLine = (line: LineId): ChangeId[] =>
  CHANGES.filter((change) => change.lines.includes(line)).map((change) => change.id)

export function toolingReason(choices: Choices): string {
  const { flange, boss, groove } = choices
  if (flange && boss)
    return 'The pattern and core box form the sand mold. The thicker flange and the moved boss both change that shape, so last year’s set won’t fit. Dropping only one of them still needs a new set.'
  if (flange)
    return 'The thicker flange changes the shape of the sand mold, so last year’s pattern and core box won’t fit. Leave the flange at rev B and this drops to $0.'
  if (boss)
    return 'The moved boss changes the shape of the sand mold, so last year’s pattern and core box won’t fit. Leave the boss at rev B and this drops to $0.'
  if (groove)
    return 'The casting keeps last year’s shape, so the same pattern and core box still work. The groove is cut on the mill afterward.'
  return 'The casting keeps last year’s shape, so the same pattern and core box still work.'
}

export const isOn = (choices: Choices) => CHANGE_IDS.filter((id) => choices[id])
export const isOff = (choices: Choices) => CHANGE_IDS.filter((id) => !choices[id])

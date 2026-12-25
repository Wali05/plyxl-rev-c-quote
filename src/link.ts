import { CHANGES, changesOnLine, type LineId } from './changes'
import type { ChangeId } from './pricing'

/** What is lit up right now, on the drawing and in the quote at the same time. */
export interface Link {
  changes: readonly ChangeId[]
  lines: readonly LineId[]
}

export const NOTHING: Link = { changes: [], lines: [] }

export const linkChange = (id: ChangeId): Link => ({
  changes: [id],
  lines: CHANGES.find((change) => change.id === id)?.lines ?? [],
})

export const linkLine = (line: LineId): Link => ({ changes: changesOnLine(line), lines: [line] })

/** Hover and focus handlers that light up a link and put it out again. */
export const linkHandlers = (link: Link, onLink: (link: Link) => void) => ({
  onMouseEnter: () => onLink(link),
  onMouseLeave: () => onLink(NOTHING),
  onFocus: () => onLink(link),
  onBlur: () => onLink(NOTHING),
})

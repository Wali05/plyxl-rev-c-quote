import { useId, useRef, type KeyboardEvent, type PointerEvent } from 'react'
import { CHANGES } from '../changes'
import { linkChange, linkHandlers, type Link } from '../link'
import { changeEffect, money, REV_B, type ChangeId, type Choices } from '../pricing'
import { layoutFor } from './geometry'
import { Highlight, PartViews } from './PartViews'

const CAPTIONS: Record<ChangeId, string> = {
  flange: `Goes from 0.50 to 0.62 in thick. The extra metal costs $0.855, which adds ${money(changeEffect('flange').price)} to the price of each piece.`,
  boss: 'Its centerline moves from 1.60 to 2.00 in. No cost per piece, but it changes the shape of the mold.',
  groove: `0.18 in wide and 0.10 in deep. The machining costs $1.20, which adds ${money(changeEffect('groove').price)} to the price of each piece.`,
  note: 'Note 3 now says “break” where it said “remove”. Same work, so there is nothing to charge.',
}

interface Props {
  choices: Choices
  narrow: boolean
  position: number
  onMove: (position: number) => void
  link: Link
  onLink: (link: Link) => void
  pinned: ChangeId | null
  onPin: (id: ChangeId) => void
}

export function DrawingSheet({ choices, narrow, position, onMove, link, onLink, pinned, onPin }: Props) {
  const clip = useId()
  const sheet = useRef<HTMLDivElement>(null)
  const dragging = useRef(false)
  const layout = layoutFor(narrow)
  const { width, height } = layout
  const x = position * width
  const percent = Math.round(position * 100)
  const tagGap = narrow ? 27 : 32

  const follow = (event: PointerEvent) => {
    const box = sheet.current!.getBoundingClientRect()
    onMove((event.clientX - box.left) / box.width)
  }

  const onPointerDown = (event: PointerEvent<HTMLDivElement>) => {
    const target = event.target as Element
    if (event.button !== 0 || target.closest('.callout')) return
    // On touch, only the handle drags. The rest of the sheet still scrolls the page.
    if (event.pointerType !== 'mouse' && !target.closest('.divider')) return
    dragging.current = true
    event.currentTarget.setPointerCapture(event.pointerId)
    follow(event)
  }

  const onKeyDown = (event: KeyboardEvent) => {
    const step = event.shiftKey ? 0.1 : 0.02
    const to: Record<string, number> = {
      ArrowRight: position + step,
      ArrowUp: position + step,
      ArrowLeft: position - step,
      ArrowDown: position - step,
      PageUp: position + 0.1,
      PageDown: position - 0.1,
      Home: 0,
      End: 1,
    }
    const next = to[event.key]
    if (next === undefined) return
    event.preventDefault()
    onMove(Math.min(1, Math.max(0, next)))
  }

  const captioned = link.changes.length === 1 ? CHANGES.find((change) => change.id === link.changes[0]) : undefined

  return (
    <section className="drawing" aria-label="Part drawing, rev B and rev C">
      <div
        className="sheet drawing-sheet"
        ref={sheet}
        style={{ aspectRatio: `${width} / ${height}` }}
        onPointerDown={onPointerDown}
        onPointerMove={(event) => dragging.current && follow(event)}
        onPointerUp={() => (dragging.current = false)}
        onPointerCancel={() => (dragging.current = false)}
      >
        <svg
          viewBox={`0 0 ${width} ${height}`}
          role="img"
          aria-label="Pump housing KM-PH-204: section A-A, front view, detail of the flange face, and drawing notes. The left of the divider shows rev C and the right shows rev B."
        >
          <defs>
            <clipPath id={`${clip}-c`}>
              <rect x="0" y="0" width={x} height={height} />
            </clipPath>
            <clipPath id={`${clip}-b`}>
              <rect x={x} y="0" width={width - x} height={height} />
            </clipPath>
          </defs>
          <g clipPath={`url(#${clip}-b)`}>
            <PartViews choices={REV_B} layout={layout} />
            <text className="side-name" x={x + tagGap} y="24" fontSize={layout.text + 1.5}>
              {narrow ? 'Rev B' : 'Rev B, last year'}
            </text>
          </g>
          <g clipPath={`url(#${clip}-c)`}>
            <PartViews choices={choices} layout={layout} />
            <text className="side-name side-name-c" x={x - tagGap} y="24" fontSize={layout.text + 1.5} textAnchor="end">
              {narrow ? 'Rev C' : 'Rev C, as quoted'}
            </text>
          </g>
          {link.changes.map((id) => (
            <Highlight key={id} change={id} layout={layout} />
          ))}
        </svg>

        <div
          className="divider"
          style={{ left: `${position * 100}%` }}
          role="slider"
          tabIndex={0}
          aria-label="Divider between rev C and rev B"
          aria-orientation="horizontal"
          aria-valuemin={0}
          aria-valuemax={100}
          aria-valuenow={percent}
          aria-valuetext={`${percent}% rev C`}
          onKeyDown={onKeyDown}
        >
          <span className="divider-grip" style={{ top: `${(20 / height) * 100}%` }} aria-hidden="true">
            <svg viewBox="0 0 26 12" width="26" height="12">
              <path d="M7 1.5L2.5 6L7 10.5M19 1.5L23.5 6L19 10.5" />
            </svg>
          </span>
        </div>

        {CHANGES.map((change) => {
          const at = layout.callouts[change.id]
          const passed = position >= layout.revealAt[change.id]
          const lit = link.changes.includes(change.id)
          const shown = passed || lit
          return (
            <button
              key={change.id}
              type="button"
              className="callout"
              data-shown={shown}
              data-on={choices[change.id]}
              data-lit={lit}
              tabIndex={shown ? 0 : -1}
              aria-hidden={!shown}
              aria-pressed={pinned === change.id}
              aria-label={`${change.number}. ${change.title}${choices[change.id] ? '' : ', left at rev B'}`}
              style={{ left: `${(at.x / width) * 100}%`, top: `${(at.y / height) * 100}%` }}
              onClick={() => onPin(change.id)}
              {...linkHandlers(linkChange(change.id), onLink)}
            >
              <span>{change.number}</span>
            </button>
          )
        })}
      </div>

      <div className="wipe">
        <label htmlFor={`${clip}-range`}>All rev B</label>
        <input
          id={`${clip}-range`}
          type="range"
          min="0"
          max="100"
          step="1"
          value={percent}
          aria-label="How much of the drawing shows rev C"
          aria-valuetext={`${percent}% rev C`}
          onChange={(event) => onMove(Number(event.target.value) / 100)}
        />
        <span>All rev C</span>
      </div>

      <p className="caption">
        {captioned ? (
          <>
            <b>{captioned.title}.</b> {CAPTIONS[captioned.id]}
          </>
        ) : (
          'Drag the divider to compare the two revisions. Pick a number to see what that change costs.'
        )}
      </p>
    </section>
  )
}

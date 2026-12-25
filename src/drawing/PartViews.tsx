import { useId, type ReactNode } from 'react'
import type { ChangeId, Choices } from '../pricing'
import { CHANGE_IDS, REV_B, REV_C, sameChoices } from '../pricing'
import {
  addedFlange,
  flangeThickness,
  grooveLine,
  outletOffset,
  overallDepth,
  PART,
  project,
  sectionHalf,
  voluteOutline,
  type Layout,
  type Point,
} from './geometry'

const inches = (value: number) => value.toFixed(2)

function Arrow({ x, y, angle }: Point & { angle: number }) {
  return <path className="arrow" d="M0 0L-7 2.2V-2.2Z" transform={`translate(${x} ${y}) rotate(${angle})`} />
}

/** Dimension along x. `outside` puts the arrows and the text to the left of a gap too small to hold them. */
function DimX(p: {
  x1: number
  x2: number
  y: number
  from: number
  text: string
  changed?: boolean
  outside?: boolean
}) {
  const past = p.from > p.y ? -5 : 5
  const gap = p.from > p.y ? -4 : 4
  return (
    <g className={p.changed ? 'dim dim-changed' : 'dim'}>
      <path d={`M${p.x1} ${p.from + gap}V${p.y + past}M${p.x2} ${p.from + gap}V${p.y + past}`} />
      {p.outside ? (
        <>
          <path d={`M${p.x1 - 18} ${p.y}H${p.x1}M${p.x2} ${p.y}h14`} />
          <Arrow x={p.x1} y={p.y} angle={0} />
          <Arrow x={p.x2} y={p.y} angle={180} />
          <text x={p.x1 - 22} y={p.y} dy="0.35em" textAnchor="end">
            {p.text}
          </text>
        </>
      ) : (
        <>
          <path d={`M${p.x1} ${p.y}H${p.x2}`} />
          <Arrow x={p.x1} y={p.y} angle={180} />
          <Arrow x={p.x2} y={p.y} angle={0} />
          <text x={(p.x1 + p.x2) / 2} y={p.y} dy="0.35em" textAnchor="middle" className="knockout">
            {p.text}
          </text>
        </>
      )}
    </g>
  )
}

function DimY(p: { y1: number; y2: number; x: number; from: number; text: string }) {
  const middle = (p.y1 + p.y2) / 2
  return (
    <g className="dim">
      <path d={`M${p.from - 4} ${p.y1}H${p.x - 5}M${p.from - 4} ${p.y2}H${p.x - 5}M${p.x} ${p.y1}V${p.y2}`} />
      <Arrow x={p.x} y={p.y1} angle={-90} />
      <Arrow x={p.x} y={p.y2} angle={90} />
      <text transform={`translate(${p.x} ${middle}) rotate(-90)`} dy="0.35em" textAnchor="middle" className="knockout">
        {p.text}
      </text>
    </g>
  )
}

/** One full drawing of the part. The sheet stacks two of these, rev B under rev C, and wipes between them. */
export function PartViews({ choices, layout }: { choices: Choices; layout: Layout }) {
  const id = useId()
  const hatch = `url(#${id}-hatch)`
  const { scale, front, section, detail, notes, title } = layout
  const s = project(section, scale)
  const f = project(front, scale)
  const d = project(detail, detail.scale)
  const t = flangeThickness(choices)
  const offset = outletOffset(choices)
  const { flangeRadius, boltCircleRadius, boltRadius, bossBottom, bossTop, bossHalfWidth, groove } = PART

  const box = (at: typeof s, x1: number, y1: number, x2: number, y2: number) => {
    const [left, top] = at(x1, y1)
    const [right, bottom] = at(x2, y2)
    return { x: left, y: top, width: right - left, height: bottom - top }
  }
  const line = (at: typeof s, ...points: [number, number][]) =>
    points.map(([x, y], i) => `${i === 0 ? 'M' : 'L'}${at(x, y)}`).join('')

  const revision = sameChoices(choices, REV_C) ? 'C' : sameChoices(choices, REV_B) ? 'B' : 'C, in part'

  return (
    <g fontSize={layout.text}>
      <defs>
        <pattern id={`${id}-hatch`} width="5" height="5" patternUnits="userSpaceOnUse" patternTransform="rotate(45)">
          <rect width="5" height="5" className="metal" />
          <path d="M0 0V5" className="hatch" />
        </pattern>
        <clipPath id={`${id}-detail`}>
          <circle cx={detail.x} cy={detail.y} r={detail.r} />
        </clipPath>
      </defs>

      {/* Section A-A */}
      <g className="part">
        <path className="metal" d={line(s, [0.225, 2.1], [0.225, bossBottom], [1.325, bossBottom], [1.325, 2.1])} />
        <rect className="metal" {...box(s, -0.075, bossTop, 1.625, bossBottom)} rx="1.5" />
        <path className="edge" d={line(s, [-t, 1.25], [-t, -1.25])} />
        <path className="edge" d={line(s, [0, 1.84], [0, -2.02])} />
        <path className="edge" d={line(s, [1.25, 0.72], [1.25, -0.72])} />
        <path className="edge" d={line(s, [PART.bodyDepth, 0.72], [PART.bodyDepth, -0.72])} />
        {([1, -1] as const).map((side) => (
          <g key={side}>
            <path d={sectionHalf(s, choices, side)} style={{ fill: hatch }} />
            {choices.flange && <path className="added" d={addedFlange(s, choices, side)} />}
            {choices.groove && <path className="changed-edge" d={grooveLine(s, -t, side)} />}
            <rect
              className="void"
              {...box(s, -t, side * boltCircleRadius + boltRadius, 0, side * boltCircleRadius - boltRadius)}
            />
            <path
              className="center"
              d={line(s, [-t - 0.15, side * boltCircleRadius], [0.2, side * boltCircleRadius])}
            />
          </g>
        ))}
        <path className="center" d={line(s, [-t - 0.25, 0], [PART.bodyDepth + 0.25, 0])} />
      </g>
      <DimX
        x1={s(-t, 0)[0]}
        x2={s(0, 0)[0]}
        y={s(0, 3.42)[1]}
        from={s(0, flangeRadius)[1]}
        text={inches(t)}
        changed={choices.flange}
        outside
      />
      <DimX
        x1={s(-t, 0)[0]}
        x2={s(PART.bodyDepth, 0)[0]}
        y={s(0, -3.6)[1]}
        from={s(0, -flangeRadius)[1]}
        text={inches(overallDepth(choices))}
        changed={choices.flange}
      />
      <DimY y1={s(0, flangeRadius)[1]} y2={s(0, -flangeRadius)[1]} x={s(-1.2, 0)[0]} from={s(-t, 0)[0]} text="Ø6.25" />
      <ViewName x={s(0.8, 0)[0]} y={s(0, -3.6)[1] + 30}>
        Section A-A
      </ViewName>

      {/* Front view */}
      <g className="part">
        <circle className="metal" cx={f(0, 0)[0]} cy={f(0, 0)[1]} r={flangeRadius * scale} />
        {[0, 90, 180, 270].map((angle) => {
          const a = (angle * Math.PI) / 180
          const [cx, cy] = f(boltCircleRadius * Math.cos(a), boltCircleRadius * Math.sin(a))
          return <circle key={angle} className="void" cx={cx} cy={cy} r={boltRadius * scale} />
        })}
        <path className={choices.boss ? 'metal-light changed-edge' : 'metal-light'} d={voluteOutline(f, offset)} />
        <rect
          className={choices.boss ? 'metal changed-edge' : 'metal'}
          {...box(f, offset - bossHalfWidth, bossTop, offset + bossHalfWidth, bossBottom)}
          rx="1.5"
        />
        <path
          className="hidden-line"
          d={
            line(f, [offset - 0.36, bossTop], [offset - 0.36, 1.9]) +
            line(f, [offset + 0.36, bossTop], [offset + 0.36, 1.0])
          }
        />
        <circle className="metal" cx={f(0, 0)[0]} cy={f(0, 0)[1]} r={PART.hubRadius * scale} />
        <circle className="void" cx={f(0, 0)[0]} cy={f(0, 0)[1]} r={PART.hubBoreRadius * scale} />
        <circle className="center" cx={f(0, 0)[0]} cy={f(0, 0)[1]} r={boltCircleRadius * scale} />
        <path className="center" d={line(f, [-3.35, 0], [3.35, 0]) + line(f, [0, 3.3], [0, -3.3])} />
        <path className="center" d={line(f, [offset, 4.05], [offset, 0.6])} />
        {choices.boss && (
          <rect
            className="was"
            {...box(f, PART.outletOffset.b - bossHalfWidth, bossTop, PART.outletOffset.b + bossHalfWidth, bossBottom)}
            rx="1.5"
          />
        )}
      </g>
      <DimX
        x1={f(0, 0)[0]}
        x2={f(offset, 0)[0]}
        y={f(0, 4.22)[1]}
        from={f(0, 4.0)[1]}
        text={inches(offset)}
        changed={choices.boss}
      />
      <g className="cut">
        {([1, -1] as const).map((side) => {
          const [x, y] = f(0, side * 3.42)
          return (
            <g key={side}>
              <path d={`M${x} ${y - 5}V${y + 5}M${x} ${y}h9`} />
              <Arrow x={x + 16} y={y} angle={0} />
              <text x={x - 6} y={y} dy="0.35em" textAnchor="end">
                A
              </text>
            </g>
          )
        })}
      </g>
      <g className="dim">
        <path d={`M${f(-1.62, 0)[0]} ${f(0, -3.14)[1]}L${f(-0.13, -2.9).join(' ')}`} />
        <text x={f(-1.62, 0)[0] - 4} y={f(0, -3.14)[1]} dy="0.35em" textAnchor="end">
          4× Ø0.32
        </text>
      </g>
      <ViewName x={f(0, 0)[0]} y={s(0, -3.6)[1] + 30}>
        Front
      </ViewName>

      {/* Detail B: the flange face around the groove, enlarged */}
      <g className="part">
        <circle
          className="detail-mark"
          cx={s(-t + 0.03, 0)[0]}
          cy={s(0, (groove.inner + groove.outer) / 2)[1]}
          r={0.26 * scale}
        />
        <text className="view-name" x={s(-t - 0.2, 0)[0]} y={s(0, 1.2)[1]} textAnchor="end">
          B
        </text>
        <g clipPath={`url(#${id}-detail)`}>
          <circle className="void no-stroke" cx={detail.x} cy={detail.y} r={detail.r} />
          <path style={{ fill: hatch }} d={detailFace(d, choices.groove)} />
          {choices.groove && <path className="changed-edge heavy" d={line(d, ...DETAIL_GROOVE)} />}
        </g>
        <circle className="detail-ring" cx={detail.x} cy={detail.y} r={detail.r} />
      </g>
      {choices.groove && <GrooveDims at={d} />}
      <ViewName x={detail.x} y={detail.y + detail.r + 17}>
        Detail B
      </ViewName>

      {/* Notes */}
      <g className="notes">
        <text x={notes.x} y={notes.y} className="notes-title">
          Notes
        </text>
        <text x={notes.x} y={notes.y + notes.lineHeight * 1.15}>
          1. A356-T6 per ASTM B26.
        </text>
        <text x={notes.x} y={notes.y + notes.lineHeight * 2.15}>
          2. Unmarked radii 0.12 in.
        </text>
        <text x={notes.x} y={notes.y + notes.lineHeight * 3.15} className={choices.note ? 'changed-text' : undefined}>
          {choices.note ? '3. Break all sharp edges.' : '3. Remove all sharp edges.'}
        </text>
      </g>

      {/* Title strip */}
      <TitleStrip layout={layout} revision={revision} changed={CHANGE_IDS.some((c) => choices[c])} y={title.y} />
    </g>
  )
}

/** Flange face and groove in detail B, in inches from the center of the circle. */
const DETAIL_FACE = -0.1
const DETAIL_GROOVE: [number, number][] = [
  [DETAIL_FACE, 0.09],
  [DETAIL_FACE + PART.groove.depth, 0.09],
  [DETAIL_FACE + PART.groove.depth, -0.09],
  [DETAIL_FACE, -0.09],
]

function detailFace(at: ReturnType<typeof project>, groove: boolean) {
  const points: [number, number][] = [
    [DETAIL_FACE, 1],
    ...(groove ? DETAIL_GROOVE : []),
    [DETAIL_FACE, -1],
    [1, -1],
    [1, 1],
  ]
  return `M${points.map(([x, y]) => at(x, y)).join('L')}Z`
}

function GrooveDims({ at }: { at: ReturnType<typeof project> }) {
  const [face, top] = at(...DETAIL_GROOVE[0]!)
  const [floor, bottom] = at(...DETAIL_GROOVE[2]!)
  const x = face - 9
  return (
    <g className="dim dim-changed">
      <path d={`M${face - 3} ${top}H${x - 4}M${face - 3} ${bottom}H${x - 4}M${x} ${top}V${bottom}`} />
      <Arrow x={x} y={top} angle={-90} />
      <Arrow x={x} y={bottom} angle={90} />
      <text x={x - 5} y={(top + bottom) / 2} dy="0.35em" textAnchor="end">
        0.18
      </text>
      <text x={floor + 8} y={(top + bottom) / 2} dy="0.35em" className="knockout">
        0.10 dp
      </text>
    </g>
  )
}

function ViewName({ x, y, children }: Point & { children: ReactNode }) {
  return (
    <text x={x} y={y} textAnchor="middle" className="view-name">
      {children}
    </text>
  )
}

function TitleStrip(p: { layout: Layout; revision: string; changed: boolean; y: number }) {
  const { width, title, name } = p.layout
  const wide = name === 'wide'
  const cells: { label: string; value: string; x: number; mono?: boolean; changed?: boolean }[] = wide
    ? [
        { label: 'Part', value: 'KM-PH-204', x: 0, mono: true },
        { label: 'Name', value: 'Pump housing', x: 150 },
        { label: 'Material', value: 'A356-T6', x: 300, mono: true },
        { label: 'Drawing', value: 'Sample, not for production', x: 420 },
        { label: 'Rev', value: p.revision, x: 620, changed: p.changed },
      ]
    : [
        { label: 'Part', value: 'KM-PH-204', x: 0, mono: true },
        { label: 'Drawing', value: 'Sample, not for production', x: 112 },
        { label: 'Rev', value: p.revision, x: 296, changed: p.changed },
      ]
  return (
    <g className="title-strip">
      <path
        d={`M0 ${p.y}H${width}${cells
          .slice(1)
          .map((cell) => `M${cell.x} ${p.y}V${p.y + title.height}`)
          .join('')}`}
      />
      {cells.map((cell) => (
        <g key={cell.label} transform={`translate(${cell.x + (wide ? 16 : 12)} ${p.y})`}>
          <text className="cell-label" y={wide ? 20 : 18}>
            {cell.label}
          </text>
          <text
            className={`cell-value${cell.mono ? ' mono' : ''}${cell.changed ? ' changed-text' : ''}`}
            y={wide ? 38 : 34}
          >
            {cell.value}
          </text>
        </g>
      ))}
    </g>
  )
}

/** Soft ring around whatever a change touches. Sits above both revisions, so it shows on either side of the divider. */
export function Highlight({ change, layout }: { change: ChangeId; layout: Layout }) {
  const { scale, front, section, detail, notes } = layout
  const s = project(section, scale)
  const f = project(front, scale)
  const pad = 6
  const rect = (x1: number, y1: number, x2: number, y2: number) => (
    <rect x={x1 - pad} y={y1 - pad} width={x2 - x1 + pad * 2} height={y2 - y1 + pad * 2} rx="7" />
  )
  if (change === 'flange') return <g className="highlight">{rect(...s(-0.62, 3.125), ...s(0, -3.125))}</g>
  if (change === 'boss') return <g className="highlight">{rect(...f(0.75, 3.9), ...f(2.85, 1.7))}</g>
  if (change === 'groove')
    return (
      <g className="highlight">
        <circle cx={detail.x} cy={detail.y} r={detail.r + 5} />
        <circle cx={s(-0.56, 0)[0]} cy={s(0, 1.62)[1]} r={0.26 * scale + 3} />
        <circle cx={s(-0.56, 0)[0]} cy={s(0, -1.62)[1]} r={0.26 * scale + 3} />
      </g>
    )
  const y = notes.y + notes.lineHeight * 3.15
  return <g className="highlight">{rect(notes.x, y - layout.text + 1, notes.x + layout.text * 12.6, y + 2)}</g>
}

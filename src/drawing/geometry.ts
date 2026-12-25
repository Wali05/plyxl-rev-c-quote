import type { ChangeId, Choices } from '../pricing'

// The part, in inches, with the origin on the bore axis and y pointing up.
// These dimensions are invented for this sketch. They are at least consistent:
// 0.12 in more flange over a 6.25 in disc with a 2.50 in bore is 3.1 cubic inches,
// which is 0.3 lb of A356.
export const PART = {
  flangeRadius: 3.125,
  flangeThickness: { b: 0.5, c: 0.62 },
  boreRadius: 1.25,
  boltCircleRadius: 2.8,
  boltRadius: 0.16,
  outletOffset: { b: 1.6, c: 2.0 },
  outletHalfWidth: 0.55,
  bossHalfWidth: 0.85,
  bossBottom: 3.6,
  bossTop: 3.9,
  hubRadius: 1.05,
  hubBoreRadius: 0.72,
  bodyDepth: 2.13,
  groove: { inner: 1.53, outer: 1.71, depth: 0.1 },
} as const

export const flangeThickness = (choices: Choices) => PART.flangeThickness[choices.flange ? 'c' : 'b']
export const outletOffset = (choices: Choices) => PART.outletOffset[choices.boss ? 'c' : 'b']
export const overallDepth = (choices: Choices) => PART.bodyDepth + flangeThickness(choices)

export interface Point {
  x: number
  y: number
}

export interface Layout {
  name: 'wide' | 'narrow'
  width: number
  height: number
  /** Pixels per inch for the two main views. */
  scale: number
  text: number
  /** Where the bore axis meets the back of the flange, and the front view center. */
  section: Point
  front: Point
  detail: Point & { r: number; scale: number }
  notes: Point & { lineHeight: number }
  title: { y: number; height: number }
  callouts: Record<ChangeId, Point>
  /** The divider position (0 to 1) at which each change is fully uncovered. */
  revealAt: Record<ChangeId, number>
  /** Where the divider settles on load: in a gap between views, so no dimension is cut in half. */
  rest: number
}

const WIDE: Layout = {
  name: 'wide',
  width: 720,
  height: 590,
  scale: 49,
  text: 11.5,
  section: { x: 118, y: 288 },
  front: { x: 405, y: 288 },
  detail: { x: 640, y: 206, r: 64, scale: 170 },
  notes: { x: 568, y: 392, lineHeight: 17 },
  title: { y: 538, height: 52 },
  callouts: {
    flange: { x: 21, y: 120.5 },
    boss: { x: 526, y: 81 },
    groove: { x: 595, y: 161 },
    note: { x: 552, y: 441.5 },
  },
  revealAt: { flange: 0.17, boss: 0.765, groove: 0.91, note: 0.97 },
  rest: 0.778,
}

const NARROW: Layout = {
  name: 'narrow',
  width: 380,
  height: 530,
  scale: 32,
  text: 10.5,
  section: { x: 74, y: 190 },
  front: { x: 270, y: 190 },
  detail: { x: 78, y: 404, r: 54, scale: 130 },
  notes: { x: 176, y: 378, lineHeight: 16 },
  title: { y: 484, height: 46 },
  callouts: {
    flange: { x: 17, y: 57 },
    boss: { x: 361, y: 56 },
    groove: { x: 38, y: 364 },
    note: { x: 159, y: 424 },
  },
  revealAt: { flange: 0.2, groove: 0.35, note: 0.9, boss: 0.955 },
  rest: 0.44,
}

export const layoutFor = (narrow: boolean) => (narrow ? NARROW : WIDE)

/** Inches in a view to pixels on the sheet. */
export const project =
  (origin: Point, scale: number) =>
  (x: number, y: number): [number, number] => [round(origin.x + x * scale), round(origin.y - y * scale)]

const round = (n: number) => Math.round(n * 100) / 100

export type Project = ReturnType<typeof project>
type Corner = [x: number, y: number, radius?: number]

/** Closed path through the corners, with an optional radius (in inches) at each. */
function outline(at: Project, corners: Corner[]) {
  const toward = (from: Corner, to: Corner, distance: number): [number, number] => {
    const length = Math.hypot(to[0] - from[0], to[1] - from[1])
    const t = Math.min(0.5, distance / length)
    return [from[0] + (to[0] - from[0]) * t, from[1] + (to[1] - from[1]) * t]
  }
  const parts = corners.map((corner, i) => {
    const command = i === 0 ? 'M' : 'L'
    const [x, y, radius = 0] = corner
    if (radius === 0) return `${command}${at(x, y)}`
    const before = corners.at(i - 1)!
    const after = corners[(i + 1) % corners.length]!
    return `${command}${at(...toward(corner, before, radius))}Q${at(x, y)} ${at(...toward(corner, after, radius))}`
  })
  return `${parts.join('')}Z`
}

const grooveCorners = (face: number, side: 1 | -1): Corner[] => {
  const { inner, outer, depth } = PART.groove
  return [
    [face, side * inner],
    [face + depth, side * inner],
    [face + depth, side * outer],
    [face, side * outer],
  ]
}

/** Cut material above (side 1) or below (side -1) the axis in section A-A. */
export function sectionHalf(at: Project, choices: Choices, side: 1 | -1) {
  const face = -flangeThickness(choices)
  const body = side === 1 ? 2.14 : 2.32
  const cavity = body - 0.3
  const { boreRadius, flangeRadius, hubRadius, hubBoreRadius, bodyDepth } = PART
  return outline(at, [
    [face, side * boreRadius],
    ...(choices.groove ? grooveCorners(face, side) : []),
    [face, side * flangeRadius],
    [0, side * flangeRadius, 0.06],
    [0, side * body, 0.12],
    [1.55, side * body, 0.22],
    [1.55, side * hubRadius, 0.12],
    [bodyDepth, side * hubRadius, 0.06],
    [bodyDepth, side * hubBoreRadius],
    [1.25, side * hubBoreRadius],
    [1.25, side * cavity, 0.18],
    [0, side * cavity],
    [0, side * boreRadius],
  ])
}

/** The slice of flange that rev C adds. */
export function addedFlange(at: Project, choices: Choices, side: 1 | -1) {
  const { b, c } = PART.flangeThickness
  return outline(at, [
    [-c, side * PART.boreRadius],
    ...(choices.groove ? grooveCorners(-c, side) : []),
    [-c, side * PART.flangeRadius],
    [-b, side * PART.flangeRadius],
    [-b, side * PART.boreRadius],
  ])
}

export const grooveLine = (at: Project, face: number, side: 1 | -1) =>
  grooveCorners(face, side)
    .map(([x, y], i) => `${i === 0 ? 'M' : 'L'}${at(x, y)}`)
    .join('')

/** Volute and outlet neck in the front view: one spiral that runs up into the outlet. */
export function voluteOutline(at: Project, offset: number) {
  const { outletHalfWidth, bossBottom } = PART
  const r = 2.14
  const left = offset - outletHalfWidth
  const right = offset + outletHalfWidth
  const tongue = Math.sqrt(r * r - left * left)
  const angle = Math.atan2(tongue, left)
  const joinAngle = angle + 0.1
  const join: [number, number] = [r * Math.cos(joinAngle), r * Math.sin(joinAngle)]
  const k = 0.5523
  // Circle arc from the join to the top, as one cubic.
  const h = (4 / 3) * Math.tan((Math.PI / 2 - joinAngle) / 4)
  return [
    `M${at(left, bossBottom)}L${at(left, tongue + 0.22)}`,
    `Q${at(left, tongue)} ${at(...join)}`,
    `C${at(join[0] - h * join[1], join[1] + h * join[0])} ${at(h * r, r)} ${at(0, r)}`,
    `C${at(-2.22 * k, r)} ${at(-2.22, r * k)} ${at(-2.22, 0)}`,
    `C${at(-2.22, -2.32 * k)} ${at(-2.22 * k, -2.32)} ${at(0, -2.32)}`,
    `C${at(right * k, -2.32)} ${at(right, -2.32 * k)} ${at(right, 0)}`,
    `L${at(right, bossBottom)}`,
  ].join('')
}

// Pricing for quote 5182. Everything here is computed unrounded.
// Rounding happens only in the format helpers at the bottom.

export const CHANGE_IDS = ['flange', 'boss', 'groove', 'note'] as const
export type ChangeId = (typeof CHANGE_IDS)[number]
export type Choices = Readonly<Record<ChangeId, boolean>>

export const QUANTITIES = [100, 250, 500] as const
export type Quantity = (typeof QUANTITIES)[number]

export const MARGIN = 0.28
export const SETUP_PER_RUN = 300
export const TOOLING = 8400

export const METAL_PER_LB = 2.85
const REV_B_LB = 6.1
const FLANGE_LB = 0.3
const MOLD_AND_POUR = 7.9
const HEAT_TREAT = 2.6
const REV_B_MACHINING = 4.5
const GROOVE_MACHINING = 1.2

export const REV_C: Choices = { flange: true, boss: true, groove: true, note: true }
export const REV_B: Choices = { flange: false, boss: false, groove: false, note: false }
export const GROOVE_ONLY: Choices = { ...REV_B, groove: true }

export const sameChoices = (a: Choices, b: Choices) => CHANGE_IDS.every((id) => a[id] === b[id])

export function unitCost(choices: Choices) {
  const pounds = REV_B_LB + (choices.flange ? FLANGE_LB : 0)
  const metal = pounds * METAL_PER_LB
  const machining = REV_B_MACHINING + (choices.groove ? GROOVE_MACHINING : 0)
  return {
    pounds,
    metal,
    moldAndPour: MOLD_AND_POUR,
    heatTreat: HEAT_TREAT,
    machining,
    total: metal + MOLD_AND_POUR + HEAT_TREAT + machining,
  }
}

/** price_each(qty) = (unit_cost + 300 / qty) / (1 - margin) */
export function priceEach(choices: Choices, qty: number, margin = MARGIN) {
  return (unitCost(choices).total + SETUP_PER_RUN / qty) / (1 - margin)
}

export const runTotal = (choices: Choices, qty: number) => priceEach(choices, qty) * qty

/** The flange and the boss change the shape of the casting. Either one needs a new pattern and core box. */
export const needsTooling = (choices: Choices) => choices.flange || choices.boss
export const toolingCost = (choices: Choices) => (needsTooling(choices) ? TOOLING : 0)

export const firstOrder = (choices: Choices, qty: number) => runTotal(choices, qty) + toolingCost(choices)

/** What one change adds to the cost, and to the price, of a single piece. */
export function changeEffect(id: ChangeId) {
  const cost = id === 'flange' ? FLANGE_LB * METAL_PER_LB : id === 'groove' ? GROOVE_MACHINING : 0
  return { cost, price: cost / (1 - MARGIN) }
}

// Display only. toFixed(6) first, so 1207812.4999999998 cents rounds like the 1207812.5 it stands for.
const roundUnits = (value: number, perDollar: number) => Math.round(Number((value * perDollar).toFixed(6)))

const twoPlaces = new Intl.NumberFormat('en-US', { minimumFractionDigits: 2, maximumFractionDigits: 2 })
const threePlaces = new Intl.NumberFormat('en-US', { minimumFractionDigits: 3, maximumFractionDigits: 3 })

export const money = (value: number) => `$${twoPlaces.format(roundUnits(value, 100) / 100)}`

/** Shop costs keep a third decimal when there is one: 17.385, but 18.24. */
export function shopCost(value: number) {
  const mills = roundUnits(value, 1000)
  return (mills % 10 === 0 ? twoPlaces : threePlaces).format(mills / 1000)
}

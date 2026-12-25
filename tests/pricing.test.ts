import { describe, expect, it } from 'vitest'
import { toolingReason } from '../src/changes'
import {
  CHANGE_IDS,
  changeEffect,
  firstOrder,
  GROOVE_ONLY,
  money,
  needsTooling,
  priceEach,
  REV_B,
  REV_C,
  runTotal,
  shopCost,
  toolingCost,
  unitCost,
  type Choices,
} from '../src/pricing'

const everyCombination: Choices[] = Array.from({ length: 16 }, (_, bits) => ({
  flange: Boolean(bits & 1),
  boss: Boolean(bits & 2),
  groove: Boolean(bits & 4),
  note: Boolean(bits & 8),
}))

describe('unit cost', () => {
  it('builds rev C from the lines on Plyxl’s quote', () => {
    const cost = unitCost(REV_C)
    expect(cost.pounds).toBeCloseTo(6.4, 10)
    expect(cost.metal).toBeCloseTo(18.24, 10)
    expect(cost.moldAndPour).toBe(7.9)
    expect(cost.heatTreat).toBe(2.6)
    expect(cost.machining).toBeCloseTo(5.7, 10)
    expect(cost.total).toBeCloseTo(34.44, 10)
  })

  it('builds rev B from the sample lines', () => {
    const cost = unitCost(REV_B)
    expect(cost.metal).toBeCloseTo(17.385, 10)
    expect(cost.machining).toBeCloseTo(4.5, 10)
    expect(cost.total).toBeCloseTo(32.385, 10)
  })

  it('adds only machining for the groove', () => {
    expect(unitCost(GROOVE_ONLY).total).toBeCloseTo(33.585, 10)
  })
})

describe('the nine prices at 28% margin', () => {
  it.each([
    ['rev C', REV_C, 100, '$52.00', '$5,200.00'],
    ['rev C', REV_C, 250, '$49.50', '$12,375.00'],
    ['rev C', REV_C, 500, '$48.67', '$24,333.33'],
    ['rev B', REV_B, 100, '$49.15', '$4,914.58'],
    ['rev B', REV_B, 250, '$46.65', '$11,661.46'],
    ['rev B', REV_B, 500, '$45.81', '$22,906.25'],
    ['groove only', GROOVE_ONLY, 100, '$50.81', '$5,081.25'],
    ['groove only', GROOVE_ONLY, 250, '$48.31', '$12,078.13'],
    ['groove only', GROOVE_ONLY, 500, '$47.48', '$23,739.58'],
  ] as const)('$0 at $2 pieces is $3 each, $4', (_name, choices, qty, each, total) => {
    expect(money(priceEach(choices, qty))).toBe(each)
    expect(money(runTotal(choices, qty))).toBe(total)
  })

  it('multiplies the unrounded price, not the displayed one', () => {
    expect(runTotal(REV_C, 500)).toBeCloseTo(24333.3333, 3)
    expect(48.67 * 500).toBeCloseTo(24335, 6)
  })
})

describe('tooling', () => {
  it('is $8,400 whenever the flange or the boss changes, and $0 otherwise', () => {
    for (const choices of everyCombination) {
      expect(toolingCost(choices)).toBe(choices.flange || choices.boss ? 8400 : 0)
    }
  })

  it('is charged once, not once per change', () => {
    expect(toolingCost({ ...REV_B, flange: true })).toBe(8400)
    expect(toolingCost({ ...REV_B, boss: true })).toBe(8400)
    expect(toolingCost({ ...REV_B, flange: true, boss: true })).toBe(8400)
  })

  it('stays when only one of the two is turned off', () => {
    expect(toolingCost({ ...REV_C, flange: false })).toBe(8400)
    expect(toolingCost({ ...REV_C, boss: false })).toBe(8400)
    expect(toolingCost({ ...REV_C, flange: false, boss: false })).toBe(0)
  })

  it('explains itself in line with the charge', () => {
    for (const choices of everyCombination) {
      expect(toolingReason(choices).includes('won’t fit')).toBe(needsTooling(choices))
      expect(toolingReason(choices).includes('still work')).toBe(!needsTooling(choices))
    }
  })
})

describe('a first order of 100', () => {
  it('compares full rev C with the groove only', () => {
    expect(money(firstOrder(REV_C, 100))).toBe('$13,600.00')
    expect(money(firstOrder(GROOVE_ONLY, 100))).toBe('$5,081.25')
  })
})

describe('what each change adds', () => {
  it('matches the four callouts', () => {
    expect(changeEffect('flange').cost).toBeCloseTo(0.855, 10)
    expect(money(changeEffect('flange').price)).toBe('$1.19')
    expect(changeEffect('groove').cost).toBeCloseTo(1.2, 10)
    expect(money(changeEffect('groove').price)).toBe('$1.67')
    expect(changeEffect('boss').cost).toBe(0)
    expect(changeEffect('note').cost).toBe(0)
  })

  it('accounts for the whole step from rev B to any version', () => {
    for (const choices of everyCombination) {
      const added = CHANGE_IDS.filter((id) => choices[id]).reduce((sum, id) => sum + changeEffect(id).price, 0)
      expect(priceEach(choices, 250) - priceEach(REV_B, 250)).toBeCloseTo(added, 10)
    }
  })
})

describe('display rounding', () => {
  it('rounds half a cent up even when floating point lands just under it', () => {
    expect(money(12078.124999999998)).toBe('$12,078.13')
    expect(money(0)).toBe('$0.00')
  })

  it('shows a third decimal on shop costs only when there is one', () => {
    expect(shopCost(17.385)).toBe('17.385')
    expect(shopCost(6.4 * 2.85)).toBe('18.24')
    expect(shopCost(7.9)).toBe('7.90')
  })
})

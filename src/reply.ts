import { isOff, isOn } from './changes'
import {
  changeEffect,
  firstOrder,
  money,
  needsTooling,
  priceEach,
  QUANTITIES,
  runTotal,
  TOOLING,
  type ChangeId,
  type Choices,
} from './pricing'

const WITH: Record<ChangeId, string> = {
  flange: 'the thicker flange',
  boss: 'the moved outlet boss',
  groove: 'the O-ring groove',
  note: 'the reworded note',
}

const WITHOUT: Record<ChangeId, string> = {
  flange: 'flange',
  boss: 'outlet boss',
  groove: 'plain flange face',
  note: 'note wording',
}

const SHORT: Partial<Record<ChangeId, string>> = { flange: 'flange', boss: 'outlet boss' }

function list(items: string[]) {
  if (items.length < 3) return items.join(' and ')
  return `${items.slice(0, -1).join(', ')} and ${items.at(-1)}`
}

const capital = (text: string) => text.charAt(0).toUpperCase() + text.slice(1)

function opening(choices: Choices) {
  const on = isOn(choices)
  const off = isOff(choices)
  if (off.length === 0) return 'Here is KM-PH-204 at rev C. Four things changed since last year’s rev B.'
  if (on.length === 0)
    return 'Here is KM-PH-204 the way you bought it last year, at rev B, with none of the rev C changes.'
  const stays = off.length === 1 ? 'stays' : 'stay'
  return `Here is KM-PH-204 with ${list(on.map((id) => WITH[id]))} from rev C. The ${list(off.map((id) => WITHOUT[id]))} ${stays} as on rev B.`
}

function tooling(choices: Choices) {
  if (!needsTooling(choices)) return 'There is no tooling charge, because last year’s pattern and core box still fit.'
  const shape = isOn(choices).filter((id) => id in SHORT)
  const verb = shape.length === 1 ? 'changes' : 'change'
  return `${capital(list(shape.map((id) => WITH[id])))} ${verb} the shape of the casting, so it needs a new pattern and core box: ${money(TOOLING)}, one time.`
}

function perPiece(choices: Choices) {
  const parts: string[] = []
  if (choices.flange) parts.push(`the flange adds ${money(changeEffect('flange').price)} a piece in metal`)
  if (choices.groove) parts.push(`the groove adds ${money(changeEffect('groove').price)} a piece in machining`)
  return parts.length ? `${capital(list(parts))}.` : ''
}

function closing(choices: Choices) {
  if (needsTooling(choices)) {
    const shape = isOn(choices).flatMap((id) => SHORT[id] ?? [])
    const without = { ...choices, flange: false, boss: false }
    return `If the ${list(shape)} can stay at rev B, a first order of 100 drops from ${money(firstOrder(choices, 100))} to ${money(firstOrder(without, 100))}. Would that work?`
  }
  if (isOn(choices).length > 0) return 'Can you confirm the flange and outlet boss can stay at rev B?'
  return 'If you do need rev C, I can price the changes one at a time.'
}

/** The reply to Tom for the current choices. Same choices in, same words out. */
export function composeReply(choices: Choices): string {
  const prices = QUANTITIES.map(
    (qty) => `${qty} pieces: ${money(priceEach(choices, qty))} each, ${money(runTotal(choices, qty))}`,
  ).join('\n')
  const why = [tooling(choices), perPiece(choices)].filter(Boolean).join(' ')
  return ['Hi Tom,', opening(choices), prices, why, closing(choices), 'Eli'].join('\n\n')
}

/**
 * What is in the reply box. While `edited` is null the box follows the quote.
 * Once Eli types, those words stay put until Eli asks for the new version.
 */
export interface Draft {
  edited: string | null
  /** The generated text that was current when the edits were made, or last kept. */
  basedOn: string
}

export const FOLLOWING: Draft = { edited: null, basedOn: '' }

export const draftText = (draft: Draft, generated: string) => draft.edited ?? generated

export function typeInDraft(draft: Draft, text: string, generated: string): Draft {
  if (text === generated) return FOLLOWING
  return { edited: text, basedOn: draft.edited === null ? generated : draft.basedOn }
}

export const isStale = (draft: Draft, generated: string) => draft.edited !== null && draft.basedOn !== generated

export const keepEdits = (draft: Draft, generated: string): Draft => ({ ...draft, basedOn: generated })

import { describe, expect, it } from 'vitest'
import { GROOVE_ONLY, needsTooling, REV_B, REV_C, type Choices } from '../src/pricing'
import { composeReply, draftText, FOLLOWING, isStale, keepEdits, typeInDraft } from '../src/reply'

const everyCombination: Choices[] = Array.from({ length: 16 }, (_, bits) => ({
  flange: Boolean(bits & 1),
  boss: Boolean(bits & 2),
  groove: Boolean(bits & 4),
  note: Boolean(bits & 8),
}))

describe('the reply to Tom', () => {
  it('quotes full rev C and offers the cheaper route', () => {
    const reply = composeReply(REV_C)
    expect(reply).toContain('100 pieces: $52.00 each, $5,200.00')
    expect(reply).toContain('250 pieces: $49.50 each, $12,375.00')
    expect(reply).toContain('500 pieces: $48.67 each, $24,333.33')
    expect(reply).toContain('$8,400.00, one time')
    expect(reply).toContain('drops from $13,600.00 to $5,081.25')
  })

  it('quotes the groove only and asks Tom to confirm the rest stays', () => {
    const reply = composeReply(GROOVE_ONLY)
    expect(reply).toContain('with the O-ring groove from rev C')
    expect(reply).toContain('The flange, outlet boss and note wording stay as on rev B.')
    expect(reply).toContain('100 pieces: $50.81 each, $5,081.25')
    expect(reply).toContain('no tooling charge')
    expect(reply).toContain('Can you confirm the flange and outlet boss can stay at rev B?')
    expect(reply).not.toContain('$8,400')
  })

  it('names only the change that needs tooling', () => {
    const reply = composeReply({ ...REV_B, boss: true })
    expect(reply).toContain('The moved outlet boss changes the shape')
    expect(reply).toContain('If the outlet boss can stay at rev B')
    expect(reply).not.toContain('thicker flange')
  })

  it('mentions the tooling charge exactly when there is one', () => {
    for (const choices of everyCombination) {
      const reply = composeReply(choices)
      expect(reply.includes('$8,400.00')).toBe(needsTooling(choices))
      expect(reply).not.toMatch(/undefined|NaN| {2}|\n{3}/)
    }
  })
})

describe('the draft', () => {
  const revC = composeReply(REV_C)
  const groove = composeReply(GROOVE_ONLY)

  it('follows the quote until someone types', () => {
    expect(draftText(FOLLOWING, revC)).toBe(revC)
    expect(draftText(FOLLOWING, groove)).toBe(groove)
  })

  it('keeps manual edits when the choices change, and says the quote moved', () => {
    const draft = typeInDraft(FOLLOWING, 'My own words', revC)
    expect(isStale(draft, revC)).toBe(false)
    expect(draftText(draft, groove)).toBe('My own words')
    expect(isStale(draft, groove)).toBe(true)
  })

  it('stays flagged while typing continues, until the edits are kept or replaced', () => {
    const draft = typeInDraft(typeInDraft(FOLLOWING, 'My own', revC), 'My own words', groove)
    expect(isStale(draft, groove)).toBe(true)
    const kept = keepEdits(draft, groove)
    expect(isStale(kept, groove)).toBe(false)
    expect(draftText(kept, groove)).toBe('My own words')
  })

  it('goes back to following when the text is put back', () => {
    const draft = typeInDraft(FOLLOWING, 'x', revC)
    expect(typeInDraft(draft, revC, revC)).toBe(FOLLOWING)
  })
})

import { firstOrder, GROOVE_ONLY, money, REV_C, sameChoices, type Choices } from './pricing'

interface Props {
  choices: Choices
  onChoose: (choices: Choices) => void
}

export function FirstOrder({ choices, onChoose }: Props) {
  const offering = sameChoices(choices, GROOVE_ONLY)
  const full = firstOrder(REV_C, 100)
  const groove = firstOrder(GROOVE_ONLY, 100)
  return (
    <section className="first-order" aria-labelledby="first-order-title">
      <h2 id="first-order-title">A first order of 100</h2>
      <dl>
        <div data-on={sameChoices(choices, REV_C)}>
          <dt>
            Full rev C <small>new tooling</small>
          </dt>
          <dd>{money(full)}</dd>
        </div>
        <div data-on={offering}>
          <dt>
            Groove only <small>last year’s tooling</small>
          </dt>
          <dd>{money(groove)}</dd>
        </div>
      </dl>
      <p>{money(full - groove)} less, if Tom can keep last year’s flange and boss.</p>
      <button
        type="button"
        className={offering ? 'button' : 'button button-ink'}
        onClick={() => onChoose(offering ? REV_C : GROOVE_ONLY)}
      >
        {offering ? 'Back to full rev C' : 'Offer the groove only'}
      </button>
    </section>
  )
}

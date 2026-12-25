import type { ReactNode } from 'react'
import { CHANGES, changesOnLine, toolingReason, type LineId } from './changes'
import { linkHandlers, linkLine, NOTHING, type Link } from './link'
import {
  MARGIN,
  METAL_PER_LB,
  money,
  priceEach,
  QUANTITIES,
  REV_B,
  runTotal,
  SETUP_PER_RUN,
  shopCost,
  toolingCost,
  unitCost,
  type Choices,
  type Quantity,
} from './pricing'
import { Tick } from './Tick'

interface Props {
  choices: Choices
  quantity: Quantity
  onQuantity: (quantity: Quantity) => void
  link: Link
  onLink: (link: Link) => void
}

/** Numbers of the changes that move a cost line right now. The others keep their space, so columns hold still. */
function Badges({ line, choices }: { line: LineId; choices: Choices }) {
  const ids = changesOnLine(line)
  return CHANGES.filter((change) => ids.includes(change.id)).map((change) => (
    <span key={change.id} className="badge badge-small" title={change.title} hidden={!choices[change.id]}>
      {change.number}
    </span>
  ))
}

/** Keeps the decimal points lined up when one cost has a third decimal. */
function Cost({ value }: { value: number }) {
  const text = shopCost(value)
  const short = text.length - text.indexOf('.') === 3
  return (
    <>
      <Tick value={text} />
      {short && <span className="mill" aria-hidden="true" />}
    </>
  )
}

export function Quote({ choices, quantity, onQuantity, link, onLink }: Props) {
  const cost = unitCost(choices)
  const setup = SETUP_PER_RUN / quantity
  const tooling = toolingCost(choices)

  const row = (name: ReactNode, how: string, value: number, line?: LineId) => (
    <tr data-lit={line ? link.lines.includes(line) : undefined} {...(line ? linkHandlers(linkLine(line), onLink) : {})}>
      <th scope="row">
        {name}
        {line && <Badges line={line} choices={choices} />}
      </th>
      <td>{how}</td>
      <td>
        <Cost value={value} />
      </td>
    </tr>
  )

  return (
    <section className="quote" aria-labelledby="quote-title">
      <div className="quote-tables">
        <div>
          <table className="costs">
            <caption id="quote-title">Cost of one piece</caption>
            <tbody>
              {row('A356 aluminum', `${cost.pounds.toFixed(1)} lb × ${money(METAL_PER_LB)}`, cost.metal, 'metal')}
              {row('Mold and pour', '0.16 hr', cost.moldAndPour)}
              {row('Heat treat T6', 'Oven 2', cost.heatTreat)}
              {row('Machining', '2 ops, VF-3', cost.machining, 'machining')}
              {row('Setup', `$${SETUP_PER_RUN} ÷ ${quantity}`, setup)}
            </tbody>
            <tfoot>
              {row('Cost', `each, at ${quantity}`, cost.total + setup)}
              <tr>
                <th scope="row">Price</th>
                <td>cost ÷ {(1 - MARGIN).toFixed(2)}</td>
                <td>
                  <Tick value={money(priceEach(choices, quantity))} />
                  <span className="mill" aria-hidden="true" />
                </td>
              </tr>
            </tfoot>
          </table>
        </div>

        <div>
          <table className="prices">
            <caption>Price at {(MARGIN * 100).toFixed(0)}% margin</caption>
            <thead>
              <tr>
                <th scope="col">Quantity</th>
                <th scope="col">Rev B</th>
                <th scope="col">Each</th>
                <th scope="col">Total</th>
              </tr>
            </thead>
            <tbody>
              {QUANTITIES.map((qty) => (
                <tr key={qty} data-on={qty === quantity} onClick={() => onQuantity(qty)}>
                  <th scope="row">
                    <label>
                      <input
                        type="radio"
                        name="quantity"
                        checked={qty === quantity}
                        onChange={() => onQuantity(qty)}
                        aria-label={`Show the cost at ${qty} pieces`}
                      />
                      {qty}
                    </label>
                  </th>
                  <td>{money(priceEach(REV_B, qty))}</td>
                  <td>
                    <Tick value={money(priceEach(choices, qty))} />
                  </td>
                  <td>
                    <Tick value={money(runTotal(choices, qty))} />
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>

      <div
        className="tooling"
        data-lit={link.lines.includes('tooling')}
        data-charged={tooling > 0}
        onMouseEnter={() => onLink(linkLine('tooling'))}
        onMouseLeave={() => onLink(NOTHING)}
      >
        <p>
          <b>Pattern and core box, once</b>
          <Badges line="tooling" choices={choices} />
          <strong>
            <Tick value={money(tooling)} />
          </strong>
        </p>
        <p>{toolingReason(choices)}</p>
      </div>
    </section>
  )
}

import { useState } from 'react'
import { ChangeList } from './ChangeList'
import { DrawingSheet } from './drawing/DrawingSheet'
import { layoutFor } from './drawing/geometry'
import { FirstOrder } from './FirstOrder'
import { useDivider, useMedia } from './hooks'
import { linkChange, NOTHING, type Link } from './link'
import { firstOrder, money, priceEach, REV_C, toolingCost, type ChangeId, type Choices, type Quantity } from './pricing'
import { Quote } from './Quote'
import { composeReply } from './reply'
import { ReplyBox } from './ReplyBox'
import { Tick } from './Tick'

export function App() {
  const [choices, setChoices] = useState<Choices>(REV_C)
  const [quantity, setQuantity] = useState<Quantity>(100)
  const [hovered, setHovered] = useState<Link>(NOTHING)
  const [pinned, setPinned] = useState<ChangeId | null>(null)
  const narrow = useMedia('(max-width: 620px)')
  const divider = useDivider(0, layoutFor(narrow).rest)

  const link = hovered !== NOTHING ? hovered : pinned ? linkChange(pinned) : NOTHING

  /** Slide the divider far enough to show a change, if it isn't showing already. */
  const reveal = (id: ChangeId) => {
    const needed = layoutFor(narrow).revealAt[id]
    if (divider.current.current < needed) divider.glide(Math.min(1, needed + 0.03))
  }

  const pin = (id: ChangeId) => {
    setPinned(pinned === id ? null : id)
    if (pinned !== id) reveal(id)
  }

  const toggle = (id: ChangeId) => {
    setChoices({ ...choices, [id]: !choices[id] })
    reveal(id)
  }

  const choose = (next: Choices) => {
    setChoices(next)
    setPinned(null)
    divider.glide(1)
  }

  const each = money(priceEach(choices, 100))
  const first = money(firstOrder(choices, 100))
  const tooling = toolingCost(choices)

  return (
    <div className="desk">
      <header className="top">
        <div>
          <p>Tom Kessler, Kestrel Marine</p>
          <h1>“Same as last year’s, but rev C.”</h1>
        </div>
        <p className="top-note">
          Four things changed on the drawing. Two add cost to every piece, and two need new tooling. Switch any of them
          off to see what else Tom could order.
        </p>
        <dl>
          <div>
            <dt>Quote</dt>
            <dd>5182</dd>
          </div>
          <div>
            <dt>Pump housing</dt>
            <dd className="mono">KM-PH-204</dd>
          </div>
        </dl>
      </header>

      <main>
        <DrawingSheet
          choices={choices}
          narrow={narrow}
          position={divider.position}
          onMove={divider.move}
          link={link}
          onLink={setHovered}
          pinned={pinned}
          onPin={pin}
        />
        <div className="sheet paper">
          <ChangeList choices={choices} onToggle={toggle} link={link} onLink={setHovered} pinned={pinned} onPin={pin} />
          <Quote choices={choices} quantity={quantity} onQuantity={setQuantity} link={link} onLink={setHovered} />
          <div className="offer">
            <FirstOrder choices={choices} onChoose={choose} />
            <ReplyBox generated={composeReply(choices)} />
          </div>
        </div>
        <footer>
          <p>
            Quote 5182, Summit Castings, Tom’s message, the rev C costs and prices, and the $8,400 tooling come from the
            example on <a href="https://plyxl.com">plyxl.com</a>. Rev B, this drawing and the four changes are an
            unofficial sketch on sample data. Not made by or affiliated with Plyxl.
          </p>
          <p>
            Built by Wali Ahed Hussain · <a href="https://wali.codes">wali.codes</a>
          </p>
        </footer>
      </main>

      <div className="price-bar" aria-hidden="true">
        <span>
          100 pieces{' '}
          <b>
            <Tick value={each} />
          </b>{' '}
          each
        </span>
        <span>
          {tooling ? 'With tooling' : 'No tooling'}{' '}
          <b>
            <Tick value={first} />
          </b>
        </span>
      </div>
      <p className="sr-only" role="status">
        {`100 pieces at ${each} each. Tooling ${money(tooling)}. First order ${first}.`}
      </p>
    </div>
  )
}

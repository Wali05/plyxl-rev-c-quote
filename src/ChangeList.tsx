import { CHANGES } from './changes'
import { linkChange, linkHandlers, type Link } from './link'
import type { ChangeId, Choices } from './pricing'

interface Props {
  choices: Choices
  onToggle: (id: ChangeId) => void
  link: Link
  onLink: (link: Link) => void
  pinned: ChangeId | null
  onPin: (id: ChangeId) => void
}

export function ChangeList({ choices, onToggle, link, onLink, pinned, onPin }: Props) {
  return (
    <section className="changes" aria-labelledby="changes-title">
      <header>
        <h2 id="changes-title">What changed in rev C</h2>
        <span>Cost each</span>
        <span>Tooling</span>
      </header>
      <ul>
        {CHANGES.map((change) => (
          <li
            key={change.id}
            data-on={choices[change.id]}
            data-lit={link.changes.includes(change.id)}
            {...linkHandlers(linkChange(change.id), onLink)}
          >
            <input
              type="checkbox"
              role="switch"
              className="switch"
              checked={choices[change.id]}
              onChange={() => onToggle(change.id)}
              aria-label={`Include change ${change.number}: ${change.title}`}
            />
            <button
              type="button"
              className="change-name"
              aria-pressed={pinned === change.id}
              onClick={() => onPin(change.id)}
            >
              <span className="badge">{change.number}</span>
              <span>
                <b>{change.title}</b>
                <small>{change.detail}</small>
              </span>
            </button>
            <span className="change-cost">
              <b>{change.cost}</b>
              <small>{change.costNote}</small>
            </span>
            <span className="change-tooling">
              <b>{change.tooling}</b>
              <small>{change.toolingNote}</small>
            </span>
          </li>
        ))}
      </ul>
    </section>
  )
}

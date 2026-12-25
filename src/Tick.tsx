import { useState } from 'react'

/** A figure that tints for a moment when it changes, and never on first load. */
export function Tick({ value }: { value: string }) {
  const [seen, setSeen] = useState({ value, changes: 0 })
  if (seen.value !== value) setSeen({ value, changes: seen.changes + 1 })
  return (
    <span key={seen.changes} className={seen.changes > 0 ? 'tick' : undefined}>
      {value}
    </span>
  )
}

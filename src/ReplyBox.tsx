import { useEffect, useRef, useState } from 'react'
import { draftText, FOLLOWING, isStale, keepEdits, typeInDraft, type Draft } from './reply'

async function copyText(box: HTMLTextAreaElement) {
  try {
    await navigator.clipboard.writeText(box.value)
    return true
  } catch {
    // Clipboard access is blocked on file:// and some embeds. Selecting the text still works there.
    box.focus()
    box.select()
    return document.execCommand?.('copy') ?? false
  }
}

export function ReplyBox({ generated }: { generated: string }) {
  const [draft, setDraft] = useState<Draft>(FOLLOWING)
  const [copied, setCopied] = useState<'no' | 'yes' | 'selected'>('no')
  const box = useRef<HTMLTextAreaElement>(null)
  const text = draftText(draft, generated)
  const stale = isStale(draft, generated)

  useEffect(() => setCopied('no'), [text])
  useEffect(() => {
    if (copied !== 'yes') return
    const timer = setTimeout(() => setCopied('no'), 2000)
    return () => clearTimeout(timer)
  }, [copied])

  return (
    <section className="reply" aria-labelledby="reply-title">
      <header>
        <h2 id="reply-title">Reply to Tom Kessler</h2>
        <span>{draft.edited === null ? 'Follows the quote' : 'Edited by you'}</span>
        <button
          type="button"
          className="button button-small"
          onClick={async () => setCopied((await copyText(box.current!)) ? 'yes' : 'selected')}
        >
          <span aria-live="polite">
            {copied === 'yes' ? 'Copied' : copied === 'selected' ? 'Press Ctrl+C' : 'Copy'}
          </span>
        </button>
      </header>
      {stale && (
        <div className="stale" role="status">
          <p>The quote changed after you edited this.</p>
          <button type="button" onClick={() => setDraft(FOLLOWING)}>
            Replace with new reply
          </button>
          <button type="button" onClick={() => setDraft(keepEdits(draft, generated))}>
            Keep mine
          </button>
        </div>
      )}
      <textarea
        ref={box}
        aria-labelledby="reply-title"
        value={text}
        spellCheck={false}
        onChange={(event) => setDraft(typeInDraft(draft, event.target.value, generated))}
      />
    </section>
  )
}

import { useCallback, useEffect, useRef, useState, useSyncExternalStore } from 'react'

export function useMedia(query: string) {
  const subscribe = useCallback(
    (onChange: () => void) => {
      const media = window.matchMedia(query)
      media.addEventListener('change', onChange)
      return () => media.removeEventListener('change', onChange)
    },
    [query],
  )
  return useSyncExternalStore(subscribe, () => window.matchMedia(query).matches)
}

const ease = (t: number) => 1 - (1 - t) ** 3

/** Divider position from 0 to 1. `glide` animates there, unless the visitor prefers reduced motion. */
export function useDivider(start: number, rest: number) {
  const reduced = useMedia('(prefers-reduced-motion: reduce)')
  const [position, setPosition] = useState(reduced ? rest : start)
  const current = useRef(position)
  const frame = useRef(0)

  const place = useCallback((value: number) => {
    current.current = Math.min(1, Math.max(0, value))
    setPosition(current.current)
  }, [])

  const move = useCallback(
    (value: number) => {
      cancelAnimationFrame(frame.current)
      place(value)
    },
    [place],
  )

  const glide = useCallback(
    (to: number, duration = 500) => {
      cancelAnimationFrame(frame.current)
      if (reduced) return place(to)
      const from = current.current
      let began: number | undefined
      const step = (now: number) => {
        began ??= now
        const t = Math.min(1, (now - began) / duration)
        place(from + (to - from) * ease(t))
        if (t < 1) frame.current = requestAnimationFrame(step)
      }
      frame.current = requestAnimationFrame(step)
    },
    [place, reduced],
  )

  // One slow pass on load, so the first thing the page does is show what it is for.
  useEffect(() => {
    glide(rest, 1600)
    return () => cancelAnimationFrame(frame.current)
  }, [])

  return { position, current, move, glide }
}

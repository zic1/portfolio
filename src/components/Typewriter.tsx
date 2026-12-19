import { useEffect, useState, type ReactNode } from 'react'

const segmenter = typeof Intl !== 'undefined' && 'Segmenter' in Intl ? new Intl.Segmenter(undefined, { granularity: 'grapheme' }) : null
/** Split into user-visible characters, so emoji and CJK type out as one keystroke each. */
const chars = (s: string) => (segmenter ? [...segmenter.segment(s)].map((x) => x.segment) : [...s])
const calm = typeof matchMedia !== 'undefined' && matchMedia('(prefers-reduced-motion: reduce)').matches

interface Props {
  text: string
  /** Typing starts when this turns true (and restarts whenever `text` changes). */
  active?: boolean
  /** ms per character (with a little human jitter). */
  speed?: number
  /** ms before the first character. */
  delay?: number
  /** Keep the caret blinking after typing finishes, instead of fading it out. */
  keepCaret?: boolean
  /** How to draw the text (e.g. with iOS emoji). */
  render?: (s: string) => ReactNode
}

/**
 * Types `text` out one character at a time with a blinking caret.
 * The full text is laid out invisibly underneath, so the surrounding layout never jumps while it types.
 */
export function Typewriter({ text, active = true, speed = 60, delay = 0, keepCaret = false, render = (s) => s }: Props) {
  const all = chars(text)
  const [n, setN] = useState(calm ? all.length : 0)
  const [caret, setCaret] = useState(!calm)

  useEffect(() => {
    if (calm) return
    setN(0)
    setCaret(true)
    if (!active) return
    let i = 0
    let timer = 0
    const total = chars(text).length
    const step = () => {
      i++
      setN(i)
      if (i < total) timer = window.setTimeout(step, speed * (0.6 + Math.random() * 0.8))
      else if (!keepCaret) timer = window.setTimeout(() => setCaret(false), 1600)
    }
    timer = window.setTimeout(step, delay)
    return () => clearTimeout(timer)
  }, [text, active, speed, delay, keepCaret])

  return (
    <span className="tw" aria-label={text}>
      <span className="tw-ghost" aria-hidden="true">
        {render(text)}
      </span>
      <span className="tw-live" aria-hidden="true">
        {render(all.slice(0, n).join(''))}
        {caret && <span className="tw-caret" />}
      </span>
    </span>
  )
}

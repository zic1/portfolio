/*
 * Renders emoji as Apple (iOS) emoji images, so they look the same on every device.
 * Images come from the emoji-datasource-apple package on jsDelivr. The artwork is Apple's.
 */
import { Fragment, useState } from 'react'

const CDN = 'https://cdn.jsdelivr.net/npm/emoji-datasource-apple@16.0.0/img/apple/64/'
const PICTO = /\p{Extended_Pictographic}|\p{Regional_Indicator}|\u20e3/u

const hex = (s: string) => [...s].map((c) => c.codePointAt(0)!.toString(16).padStart(4, '0'))

/** File names to try: as typed, then with the FE0F variation selector toggled (the files are inconsistent). */
function candidates(e: string) {
  const cps = hex(e)
  const full = cps.join('-')
  const toggled = cps.includes('fe0f') ? cps.filter((c) => c !== 'fe0f').join('-') : [cps[0], 'fe0f', ...cps.slice(1)].join('-')
  return [full, toggled]
}

export function Emoji({ e, className = 'emoji' }: { e: string; className?: string }) {
  const [i, setI] = useState(0)
  const files = candidates(e)
  if (i >= files.length) return <span className={className}>{e}</span>
  return (
    <img
      className={className}
      src={`${CDN}${files[i]}.png`}
      alt={e}
      draggable={false}
      onError={() => setI(i + 1)}
    />
  )
}

const segmenter = typeof Intl !== 'undefined' && 'Segmenter' in Intl ? new Intl.Segmenter(undefined, { granularity: 'grapheme' }) : null

/** Text with every emoji swapped for its iOS image. */
export function EmojiText({ text }: { text: string }) {
  if (!segmenter || !PICTO.test(text)) return <>{text}</>
  const out: React.ReactNode[] = []
  let buf = ''
  let k = 0
  for (const { segment } of segmenter.segment(text)) {
    if (PICTO.test(segment)) {
      if (buf) out.push(<Fragment key={k++}>{buf}</Fragment>)
      buf = ''
      out.push(<Emoji key={k++} e={segment} />)
    } else buf += segment
  }
  if (buf) out.push(<Fragment key={k++}>{buf}</Fragment>)
  return <>{out}</>
}

import { useEffect, useState } from 'react'
import type { LiveListen } from '../lanyard'
import { currentLine, useLyrics } from '../lyrics'
import { EmojiText } from './Emoji'

/** Where the song is right now, in seconds (the userscript reports position + when it said so). */
function songPos(s: LiveListen) {
  if (!s.playing) return s.position
  const p = s.position + Math.max(0, Date.now() - s.at) / 1000
  return s.duration ? Math.min(s.duration, p) : p
}

/** The line being sung right now, with the next one faint underneath. Hidden if no lyrics were found. */
export function Lyrics({ song }: { song: LiveListen }) {
  const lines = useLyrics(song)
  const [pos, setPos] = useState(() => songPos(song))

  useEffect(() => {
    setPos(songPos(song))
    if (!song.playing || !lines) return
    const id = setInterval(() => setPos(songPos(song)), 200)
    return () => clearInterval(id)
    // the card hands over a fresh object every second; only restart when the report itself changes
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [song.at, song.position, song.playing, song.duration, lines])

  if (!lines?.length) return null
  const i = currentLine(lines, pos)
  const now = i >= 0 ? lines[i].text : ''
  const next = lines[i + 1]?.text ?? ''

  return (
    <div className="lyrics" aria-live="off">
      <p className="lyric-now" key={`n${i}`}>{now ? <EmojiText text={now} /> : '♪'}</p>
      <p className="lyric-next" key={`x${i}`}>{next ? <EmojiText text={next} /> : '\u00a0'}</p>
    </div>
  )
}

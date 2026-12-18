import { useEffect, useState, type RefObject } from 'react'
import { config } from '../config'
import { asset } from '../asset'

interface Line {
  t: number
  text: string
}

/** Parse "[mm:ss.xx] text" lines from an .lrc file. */
function parseLrc(src: string): Line[] {
  const out: Line[] = []
  for (const raw of src.split(/\r?\n/)) {
    const stamps = [...raw.matchAll(/\[(\d+):(\d+(?:\.\d+)?)\]/g)]
    if (!stamps.length) continue
    const text = raw.replace(/\[[^\]]*\]/g, '').trim()
    for (const m of stamps) out.push({ t: +m[1] * 60 + +m[2], text })
  }
  return out.sort((a, b) => a.t - b.t)
}

export function Lyrics({ audio }: { audio: RefObject<HTMLAudioElement | null> }) {
  const [lines, setLines] = useState<Line[]>([])
  const [idx, setIdx] = useState(-1)

  useEffect(() => {
    if (!config.music.src || !config.music.lyrics) return
    fetch(asset(config.music.lyrics))
      .then((r) => (r.ok ? r.text() : ''))
      .then((t) => setLines(parseLrc(t)))
      .catch(() => {})
  }, [])

  useEffect(() => {
    const a = audio.current
    if (!a || !lines.length) return
    const onTime = () => {
      let i = -1
      for (let k = 0; k < lines.length && lines[k].t <= a.currentTime; k++) i = k
      setIdx(i)
    }
    a.addEventListener('timeupdate', onTime)
    return () => a.removeEventListener('timeupdate', onTime)
  }, [audio, lines])

  const line = idx >= 0 ? lines[idx].text : ''
  return (
    <div className="lyrics" aria-live="polite">
      {line && (
        <p key={idx} className="lyric">
          {line}
        </p>
      )}
    </div>
  )
}

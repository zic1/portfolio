import { useEffect, useState, type RefObject } from 'react'
import { config } from '../config'
import { asset } from '../asset'

export function MusicChip({ audio }: { audio: RefObject<HTMLAudioElement | null> }) {
  const [playing, setPlaying] = useState(false)
  const [pct, setPct] = useState(0)

  useEffect(() => {
    const a = audio.current
    if (!a) return
    const sync = () => setPlaying(!a.paused)
    const time = () => setPct(a.duration ? (a.currentTime / a.duration) * 100 : 0)
    a.addEventListener('play', sync)
    a.addEventListener('pause', sync)
    a.addEventListener('timeupdate', time)
    return () => {
      a.removeEventListener('play', sync)
      a.removeEventListener('pause', sync)
      a.removeEventListener('timeupdate', time)
    }
  }, [audio])

  const toggle = () => {
    const a = audio.current
    if (!a) return
    if (a.paused) a.play().catch(() => {})
    else a.pause()
  }

  const { cover, title } = config.music
  return (
    <button className="chip" type="button" onClick={toggle} aria-label={playing ? 'pause music' : 'play music'} title={title || undefined}>
      <span className={`chip-cover${playing ? ' spin' : ''}`} style={cover ? { backgroundImage: `url("${asset(cover)}")` } : undefined} />
      <span className="chip-icon" aria-hidden="true">{playing ? '❙❙' : '▶'}</span>
      <span className="chip-bar" aria-hidden="true">
        <i style={{ width: `${pct}%` }} />
      </span>
    </button>
  )
}

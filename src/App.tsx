import { useEffect, useRef, useState } from 'react'
import { config } from './config'
import { asset } from './asset'
import { Gate } from './components/Gate'
import { Wallpaper } from './components/Wallpaper'
import { ProfileCard } from './components/ProfileCard'
import { MusicChip } from './components/MusicChip'
import { Lyrics } from './components/Lyrics'

export function App() {
  const [entered, setEntered] = useState(false)
  const audioRef = useRef<HTMLAudioElement>(null)
  const stageRef = useRef<HTMLElement>(null)

  // Gentle parallax: the scene drifts against the pointer.
  useEffect(() => {
    const el = stageRef.current
    if (!el || matchMedia('(prefers-reduced-motion: reduce)').matches) return
    let raf = 0
    let tx = 0, ty = 0, x = 0, y = 0
    const onMove = (e: PointerEvent) => {
      tx = (e.clientX / innerWidth - 0.5) * 2
      ty = (e.clientY / innerHeight - 0.5) * 2
    }
    const tick = () => {
      x += (tx - x) * 0.06
      y += (ty - y) * 0.06
      el.style.setProperty('--px', x.toFixed(4))
      el.style.setProperty('--py', y.toFixed(4))
      raf = requestAnimationFrame(tick)
    }
    addEventListener('pointermove', onMove)
    raf = requestAnimationFrame(tick)
    return () => {
      removeEventListener('pointermove', onMove)
      cancelAnimationFrame(raf)
    }
  }, [])

  const enter = () => {
    setEntered(true)
    const a = audioRef.current
    if (a) {
      a.volume = config.music.volume
      a.play().catch(() => {})
    }
  }

  return (
    <main className={`stage${entered ? ' is-in' : ''}`} ref={stageRef}>
      <h1 className="sr">{config.profile.displayName}</h1>
      <Wallpaper />
      <Lyrics audio={audioRef} />
      <div className="card-wrap">
        <ProfileCard />
      </div>
      {config.music.src && (
        <>
          <audio ref={audioRef} src={asset(config.music.src)} loop preload="auto" />
          <MusicChip audio={audioRef} />
        </>
      )}
      {!entered && <Gate onEnter={enter} />}
    </main>
  )
}

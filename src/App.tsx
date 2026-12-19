import { useEffect, useRef, useState, useCallback } from 'react'
import { config } from './config'
import { isNight, useLocalTime } from './clock'
import { Guestbook, GUESTBOOK_URL } from './components/Guestbook'
import { Gate } from './components/Gate'
import { Wallpaper } from './components/Wallpaper'
import { ProfileCard } from './components/ProfileCard'
import { Rain } from './components/Rain'
import { BlurCursor } from './components/BlurCursor'

const calm = matchMedia('(prefers-reduced-motion: reduce)').matches
const finePointer = matchMedia('(pointer: fine)').matches

export function App() {
  const [entered, setEntered] = useState(false)
  const [guestbook, setGuestbook] = useState(false)
  const closeGuestbook = useCallback(() => setGuestbook(false), [])
  const stageRef = useRef<HTMLElement>(null)
  const night = isNight(useLocalTime().hour)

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
  }

  return (
    <main className={`stage${entered ? ' is-in' : ''}${night ? ' is-night' : ''}`} ref={stageRef}>
      <h1 className="sr">{config.profile.displayName}</h1>
      <Wallpaper />
      {config.effects.rain && !calm && <Rain />}
      <div className="card-wrap">
        <ProfileCard entered={entered} onGuestbook={GUESTBOOK_URL ? () => setGuestbook((o) => !o) : undefined} guestbookOpen={guestbook} />
      </div>
      {GUESTBOOK_URL && <Guestbook open={guestbook} onClose={closeGuestbook} />}
      {!entered && <Gate onEnter={enter} />}
      {config.effects.cursorBlur && finePointer && !calm && <BlurCursor />}
    </main>
  )
}

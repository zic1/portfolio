import { useEffect, useRef, useState } from 'react'
import { config } from './config'
import { isNight, useLocalTime } from './clock'
import { Gate } from './components/Gate'
import { ProjectStack } from './components/ProjectStack'
import { Wallpaper } from './components/Wallpaper'
import { ProfileCard } from './components/ProfileCard'
import { Rain } from './components/Rain'
import { BlurCursor } from './components/BlurCursor'

const calm = matchMedia('(prefers-reduced-motion: reduce)').matches
const finePointer = matchMedia('(pointer: fine)').matches
/** ?wallpaper: for use as a desktop wallpaper (Wallpaper Engine / Lively). No gate, nothing to click. */
const wallpaperMode = import.meta.env.MODE === 'wallpaper' || new URLSearchParams(location.search).has('wallpaper')

export function App() {
  const [entered, setEntered] = useState(wallpaperMode)
  const hasProjects = config.projects.length > 0 && !wallpaperMode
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
        <ProfileCard entered={entered} />
        {hasProjects && <ProjectStack />}
      </div>
      {!entered && <Gate onEnter={enter} />}
      {config.effects.cursorBlur && finePointer && !wallpaperMode && !calm && <BlurCursor />}
    </main>
  )
}

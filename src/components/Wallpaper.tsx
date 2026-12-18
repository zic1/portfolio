import { useEffect, useRef } from 'react'
import { config } from '../config'
import { asset } from '../asset'
import { startScene } from './scene'

export function Wallpaper() {
  const w = config.wallpaper
  return (
    <div className="wallpaper" aria-hidden="true">
      {w.type === 'video' && <video className="wp-media" src={asset(w.src)} autoPlay loop muted playsInline preload="auto" />}
      {w.type === 'image' && <img className="wp-media" src={asset(w.src)} alt="" />}
      {w.type === 'scene' && <Scene />}
      <div className="wp-grain" />
      <div className="wp-vignette" />
    </div>
  )
}

function Scene() {
  const ref = useRef<HTMLCanvasElement>(null)
  useEffect(() => startScene(ref.current!, matchMedia('(prefers-reduced-motion: reduce)').matches), [])
  return <canvas ref={ref} className="wp-media" />
}

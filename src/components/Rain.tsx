import { useEffect, useRef } from 'react'
import { config } from '../config'

interface Drop {
  x: number
  y: number
  z: number // depth 0 (far) → 1 (near)
  len: number
  speed: number
}
interface Splash {
  x: number
  y: number
  t: number
  size: number
}

/** Rain over the wallpaper: three depths of slanted streaks, plus small splashes near the bottom. */
export function Rain() {
  const ref = useRef<HTMLCanvasElement>(null)

  useEffect(() => {
    const cv = ref.current!
    const ctx = cv.getContext('2d')!
    const dpr = Math.min(devicePixelRatio || 1, 2)
    let W = 0, H = 0, raf = 0, last = 0
    let drops: Drop[] = []
    const splashes: Splash[] = []
    const wind = 0.18 // horizontal drift per unit of fall

    const spawn = (anywhere: boolean): Drop => {
      const z = Math.random() ** 1.6 // more far drops than near ones
      return {
        x: Math.random() * (W + H * wind) - H * wind,
        y: anywhere ? Math.random() * H : -Math.random() * H * 0.3,
        z,
        len: 10 + z * 34,
        speed: 700 + z * 1300, // px/s
      }
    }

    const resize = () => {
      W = cv.clientWidth
      H = cv.clientHeight
      cv.width = W * dpr
      cv.height = H * dpr
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0)
      const n = Math.round(((W * H) / 3800) * config.effects.rainAmount)
      drops = Array.from({ length: n }, () => spawn(true))
    }

    const frame = (t: number) => {
      const dt = Math.min(0.05, last ? (t - last) / 1000 : 0)
      last = t
      ctx.clearRect(0, 0, W, H)
      ctx.lineCap = 'round'

      for (let i = 0; i < drops.length; i++) {
        const d = drops[i]
        const dy = d.speed * dt
        d.y += dy
        d.x += dy * wind
        const tailX = d.x - d.len * wind
        const tailY = d.y - d.len
        const g = ctx.createLinearGradient(tailX, tailY, d.x, d.y)
        const a = 0.16 + d.z * 0.42
        g.addColorStop(0, 'rgba(24,26,34,0)')
        g.addColorStop(1, `rgba(24,26,34,${a})`)
        ctx.strokeStyle = g
        ctx.lineWidth = 0.6 + d.z * 1.3
        ctx.beginPath()
        ctx.moveTo(tailX, tailY)
        ctx.lineTo(d.x, d.y)
        ctx.stroke()

        // Near drops land somewhere in the bottom band and splash; the rest fall off-screen.
        const ground = H * (0.82 + (1 - d.z) * 0.12)
        if (d.z > 0.45 && d.y > ground) {
          if (Math.random() < 0.6) splashes.push({ x: d.x, y: ground, t: 0, size: 4 + d.z * 9 })
          drops[i] = spawn(false)
        } else if (d.y - d.len > H) drops[i] = spawn(false)
      }

      for (let i = splashes.length - 1; i >= 0; i--) {
        const s = splashes[i]
        s.t += dt / 0.35
        if (s.t >= 1) {
          splashes.splice(i, 1)
          continue
        }
        const r = s.size * s.t
        ctx.strokeStyle = `rgba(24,26,34,${0.35 * (1 - s.t)})`
        ctx.lineWidth = 1
        ctx.beginPath()
        ctx.ellipse(s.x, s.y, r, r * 0.3, 0, 0, Math.PI * 2)
        ctx.stroke()
        // two little droplets thrown up
        const up = Math.sin(s.t * Math.PI) * s.size * 0.9
        ctx.fillStyle = `rgba(24,26,34,${0.4 * (1 - s.t)})`
        ctx.fillRect(s.x - r * 0.7, s.y - up, 1.2, 1.2)
        ctx.fillRect(s.x + r * 0.6, s.y - up * 0.8, 1.2, 1.2)
      }

      raf = requestAnimationFrame(frame)
    }

    resize()
    addEventListener('resize', resize)
    raf = requestAnimationFrame(frame)
    return () => {
      removeEventListener('resize', resize)
      cancelAnimationFrame(raf)
    }
  }, [])

  return <canvas ref={ref} className="rain" aria-hidden="true" />
}

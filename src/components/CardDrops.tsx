import { useEffect, useRef } from 'react'

interface Drop {
  x: number
  y: number
  r: number
  vy: number // >0 once it's heavy enough to slide
  wob: number // phase for the sideways wobble while sliding
  life: number // trail beads slowly evaporate
  bead: boolean // left behind by a sliding drop
  lastTrail: number
}

const MAX = 140
const SLIDE_R = 5.2 // drops bigger than this start running down

/**
 * Raindrops collecting on the card like on glass: small beads land, merge when they touch,
 * and once one gets heavy it runs down, leaving a trail of tiny beads behind it.
 */
export function CardDrops() {
  const ref = useRef<HTMLCanvasElement>(null)

  useEffect(() => {
    const cv = ref.current!
    const ctx = cv.getContext('2d')!
    const dpr = Math.min(devicePixelRatio || 1, 2)
    let W = 0, H = 0, raf = 0, last = 0, spawnAcc = 0
    let drops: Drop[] = []

    const resize = () => {
      W = cv.clientWidth
      H = cv.clientHeight
      cv.width = W * dpr
      cv.height = H * dpr
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0)
    }
    const ro = new ResizeObserver(resize)
    ro.observe(cv)
    resize()

    const add = (x: number, y: number, r: number, bead = false) =>
      drops.length < MAX && drops.push({ x, y, r, vy: 0, wob: Math.random() * 6, life: 1, bead, lastTrail: y })

    // start with a light scatter so the card isn't bone dry
    for (let i = 0; i < 18; i++) add(Math.random() * W, Math.random() * H, 0.8 + Math.random() * 2.2)

    const drawDrop = (d: Drop) => {
      const a = d.bead ? d.life : 1
      const { x, y, r } = d
      const ry = r * (d.vy > 0 ? 1.15 : 1) // a little teardrop stretch while running
      // body: mostly clear, darker toward the rim like a lens
      const g = ctx.createRadialGradient(x - r * 0.25, y - r * 0.3, r * 0.1, x, y, r)
      g.addColorStop(0, `rgba(255,255,255,${0.55 * a})`)
      g.addColorStop(0.6, `rgba(150,156,170,${0.1 * a})`)
      g.addColorStop(1, `rgba(40,44,56,${0.32 * a})`)
      ctx.fillStyle = g
      ctx.beginPath()
      ctx.ellipse(x, y, r, ry, 0, 0, Math.PI * 2)
      ctx.fill()
      // soft shadow under the bottom edge
      ctx.strokeStyle = `rgba(20,22,30,${0.12 * a})`
      ctx.lineWidth = Math.max(0.6, r * 0.25)
      ctx.beginPath()
      ctx.ellipse(x, y + r * 0.12, r * 0.92, ry * 0.92, 0, Math.PI * 0.15, Math.PI * 0.85)
      ctx.stroke()
      // specular glint
      if (r > 1.4) {
        ctx.fillStyle = `rgba(255,255,255,${0.95 * a})`
        ctx.beginPath()
        ctx.ellipse(x - r * 0.35, y - r * 0.4, r * 0.22, r * 0.15, -0.6, 0, Math.PI * 2)
        ctx.fill()
      }
    }

    const frame = (t: number) => {
      const dt = Math.min(0.05, last ? (t - last) / 1000 : 0)
      last = t

      // new drops landing (~3 per second)
      spawnAcc += dt * 3
      while (spawnAcc > 1) {
        spawnAcc--
        add(Math.random() * W, Math.random() * H * 0.95, 0.8 + Math.random() ** 2 * 3.4)
      }

      for (const d of drops) {
        if (d.bead) d.life -= dt * 0.08
        if (d.r > SLIDE_R && d.vy === 0) d.vy = 12
        if (d.vy > 0) {
          d.vy = Math.min(150, d.vy + dt * (60 + d.r * 18))
          d.y += d.vy * dt
          d.wob += dt * 5
          d.x += Math.sin(d.wob) * 0.35
          // leave tiny beads behind, which costs the drop a little water
          if (d.y - d.lastTrail > 7 + Math.random() * 6) {
            d.lastTrail = d.y
            add(d.x + (Math.random() - 0.5) * d.r * 0.6, d.y - d.r * 1.2, 0.7 + Math.random() * 1.1, true)
            d.r = Math.max(SLIDE_R * 0.8, d.r - 0.06)
          }
        }
      }

      // merge drops that touch (the bigger one swallows the other, keeping total water)
      for (let i = 0; i < drops.length; i++) {
        const a = drops[i]
        if (a.r === 0) continue
        for (let j = i + 1; j < drops.length; j++) {
          const b = drops[j]
          if (b.r === 0) continue
          const dx = a.x - b.x, dy = a.y - b.y
          if (dx * dx + dy * dy < (a.r + b.r) * (a.r + b.r) * 0.7) {
            const [big, small] = a.r >= b.r ? [a, b] : [b, a]
            big.r = Math.min(9, Math.sqrt(big.r * big.r + small.r * small.r))
            big.bead = false
            big.life = 1
            small.r = 0
          }
        }
      }
      drops = drops.filter((d) => d.r > 0 && d.life > 0 && d.y - d.r < H)

      ctx.clearRect(0, 0, W, H)
      for (const d of drops) drawDrop(d)
      raf = requestAnimationFrame(frame)
    }
    raf = requestAnimationFrame(frame)

    return () => {
      ro.disconnect()
      cancelAnimationFrame(raf)
    }
  }, [])

  return <canvas ref={ref} className="card-drops" aria-hidden="true" />
}

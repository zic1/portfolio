/*
 * Animated manga-style wallpaper, drawn on a canvas.
 * Washed-out monochrome summer field: inked clouds, rotating sun rays, a telephone
 * pole with sagging wires, swaying palms, wind gusts rolling through tall grass,
 * drifting petals, a passing flock, and a light film flicker.
 */

const INK = '#15161b'
const rand = (a: number, b: number) => a + Math.random() * (b - a)

interface Cloud { img: HTMLCanvasElement; x: number; y: number; speed: number; depth: number; w: number; h: number }
interface Blade { x: number; h: number; lean: number; ph: number; d: number }
interface Petal { x: number; y: number; vx: number; vy: number; r: number; rot: number; vr: number; ph: number }
interface Palm { x: number; h: number; bend: number; ph: number; fronds: number[]; scale: number }

/** Inked cumulus: outlined puffs, shaded underside, screentone dots in the shadow. */
function makeCloud(w: number, h: number): HTMLCanvasElement {
  const pad = 12
  const c = document.createElement('canvas')
  c.width = w + pad * 2
  c.height = h + pad * 2
  const g = c.getContext('2d')!
  const puffs: [number, number, number][] = []
  const n = Math.round(w / 34)
  for (let i = 0; i < n; i++) {
    const t = i / (n - 1)
    const cx = pad + w * (0.08 + t * 0.84)
    const arch = Math.sin(t * Math.PI)
    const r = h * (0.22 + arch * rand(0.22, 0.34))
    puffs.push([cx, pad + h - r * 0.9 - arch * h * 0.12, r])
    if (Math.random() < 0.55) puffs.push([cx + rand(-20, 20), pad + h - r * 0.5, r * rand(0.5, 0.8)])
  }
  const path = () => {
    g.beginPath()
    for (const [x, y, r] of puffs) {
      g.moveTo(x + r, y)
      g.arc(x, y, r, 0, Math.PI * 2)
    }
  }
  // outline: stroke every puff, then fill over the inner strokes
  g.lineWidth = 3
  g.strokeStyle = INK
  path()
  g.stroke()
  g.fillStyle = '#fff'
  path()
  g.fill()
  // a few inner contour lines for depth
  g.save()
  g.globalCompositeOperation = 'source-atop'
  g.lineWidth = 1.2
  g.strokeStyle = 'rgba(21,22,27,.45)'
  for (const [x, y, r] of puffs) {
    if (Math.random() < 0.5) continue
    g.beginPath()
    g.arc(x, y + r * 0.15, r * 0.8, Math.PI * 0.15, Math.PI * 0.55)
    g.stroke()
  }
  // underside shadow
  const sh = g.createLinearGradient(0, pad + h * 0.35, 0, pad + h)
  sh.addColorStop(0, 'rgba(21,22,27,0)')
  sh.addColorStop(1, 'rgba(21,22,27,.28)')
  g.fillStyle = sh
  g.fillRect(0, 0, c.width, c.height)
  // screentone dots fading in toward the bottom
  for (let y = pad + h * 0.55; y < c.height; y += 5) {
    const a = (y - (pad + h * 0.55)) / (h * 0.45)
    g.fillStyle = `rgba(21,22,27,${0.35 * a})`
    for (let x = (y / 5) % 2 ? 2.5 : 0; x < c.width; x += 5) {
      g.beginPath()
      g.arc(x, y, 1.1, 0, Math.PI * 2)
      g.fill()
    }
  }
  g.restore()
  return c
}

function dotPattern(ctx: CanvasRenderingContext2D, size: number, r: number) {
  const c = document.createElement('canvas')
  c.width = c.height = size
  const g = c.getContext('2d')!
  g.fillStyle = INK
  g.beginPath()
  g.arc(size / 4, size / 4, r, 0, Math.PI * 2)
  g.arc((size * 3) / 4, (size * 3) / 4, r, 0, Math.PI * 2)
  g.fill()
  return ctx.createPattern(c, 'repeat')!
}

export function startScene(cv: HTMLCanvasElement, still: boolean) {
  const ctx = cv.getContext('2d')!
  const dpr = Math.min(devicePixelRatio || 1, 2)
  let W = 0, H = 0, U = 0, raf = 0, last = 0
  let px = 0, py = 0, tpx = 0, tpy = 0

  let clouds: Cloud[] = []
  let blades: Blade[] = []
  let palms: Palm[] = []
  let hills: number[] = []
  let petals: Petal[] = []
  let tone: CanvasPattern
  let flock = { x: -1, y: 0.2, s: 0, n: 0, next: 4 }

  const build = () => {
    tone = dotPattern(ctx, 8, 1.3)
    const big = Math.max(W, H)
    clouds = Array.from({ length: 7 }, (_, i) => {
      const depth = rand(0.2, 1)
      const w = big * rand(0.22, 0.42) * (0.6 + depth * 0.5)
      const h = w * rand(0.32, 0.45)
      return { img: makeCloud(w, h), w, h, depth, x: (i / 7) * 1.3 - 0.15 + rand(-0.05, 0.05), y: rand(0.02, 0.4), speed: 0.004 + depth * 0.008 }
    }).sort((a, b) => a.depth - b.depth)
    blades = Array.from({ length: Math.round(W / 2.2) }, () => ({ x: Math.random(), h: rand(0.05, 0.16), lean: rand(-0.25, 0.35), ph: rand(0, 6.28), d: Math.random() })).sort((a, b) => a.d - b.d)
    palms = [
      { x: 0.86, h: 0.62, bend: -0.12, ph: 0, fronds: [], scale: 1 },
      { x: 0.95, h: 0.48, bend: -0.2, ph: 1.7, fronds: [], scale: 0.8 },
      { x: 0.06, h: 0.38, bend: 0.14, ph: 3.1, fronds: [], scale: 0.62 },
    ].map((p) => ({ ...p, fronds: Array.from({ length: 9 }, (_, i) => (i / 9) * Math.PI * 2 + rand(-0.2, 0.2)) }))
    hills = Array.from({ length: 64 }, (_, i) => Math.sin(i * 0.5) * 0.4 + Math.sin(i * 1.7) * 0.25 + rand(0, 0.35))
    petals = Array.from({ length: Math.round(W / 28) }, () => newPetal(true))
  }

  const newPetal = (anywhere: boolean): Petal => ({
    x: anywhere ? Math.random() : rand(-0.2, -0.02),
    y: anywhere ? Math.random() : rand(-0.1, 0.8),
    vx: rand(0.03, 0.07), vy: rand(0.008, 0.025), r: rand(2.5, 5.5), rot: rand(0, 6.28), vr: rand(-3, 3), ph: rand(0, 6.28),
  })

  const resize = () => {
    W = cv.clientWidth
    H = cv.clientHeight
    U = Math.min(H, W * 0.9) // size unit, so tall phone screens don't blow things up
    cv.width = W * dpr
    cv.height = H * dpr
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0)
    build()
  }

  /** Wind strength at screen-x for time s: a steady breeze plus gusts rolling left→right. */
  const wind = (x: number, s: number) => {
    const g1 = ((s * 0.09) % 1.6) - 0.3
    const g2 = ((s * 0.06 + 0.8) % 1.6) - 0.3
    return 0.25 + Math.sin(s * 0.8 + x * 4) * 0.08 + Math.exp(-(((x - g1) / 0.12) ** 2)) * 0.9 + Math.exp(-(((x - g2) / 0.18) ** 2)) * 0.6
  }

  const drawPalm = (p: Palm, s: number, horizon: number, off: number) => {
    const baseX = p.x * W + off
    const baseY = horizon + H * 0.04
    const h = p.h * U
    const sway = Math.sin(s * 0.9 + p.ph) * 0.03 + wind(p.x, s) * 0.03
    const topX = baseX + (p.bend + sway) * h
    const topY = baseY - h
    const midX = baseX + (p.bend * 0.25) * h
    // trunk with ring marks
    ctx.strokeStyle = INK
    ctx.lineCap = 'round'
    ctx.lineWidth = 16 * p.scale
    ctx.beginPath()
    ctx.moveTo(baseX, baseY)
    ctx.quadraticCurveTo(midX, baseY - h * 0.55, topX, topY)
    ctx.stroke()
    ctx.strokeStyle = 'rgba(255,255,255,.35)'
    ctx.lineWidth = 1.2
    for (let t = 0.06; t < 0.95; t += 0.045) {
      const x = (1 - t) ** 2 * baseX + 2 * (1 - t) * t * midX + t * t * topX
      const y = (1 - t) ** 2 * baseY + 2 * (1 - t) * t * (baseY - h * 0.55) + t * t * topY
      const r = 8 * p.scale * (1 - t * 0.4)
      ctx.beginPath()
      ctx.moveTo(x - r, y + 2)
      ctx.quadraticCurveTo(x, y - 2, x + r, y + 2)
      ctx.stroke()
    }
    // fronds: arching curves lined with leaflets
    const L = U * 0.2 * p.scale
    for (const a0 of p.fronds) {
      const a = a0 + Math.sin(s * 1.6 + a0 * 2 + p.ph) * 0.07 + sway * 2
      const dx = Math.cos(a), dy = Math.sin(a) * 0.45 - 0.35
      const ex = topX + dx * L, ey = topY + (dy + 0.6) * L * 0.9
      const cx = topX + dx * L * 0.55, cy = topY + (dy - 0.25) * L * 0.8
      ctx.strokeStyle = INK
      ctx.lineWidth = 3 * p.scale
      ctx.beginPath()
      ctx.moveTo(topX, topY)
      ctx.quadraticCurveTo(cx, cy, ex, ey)
      ctx.stroke()
      ctx.lineWidth = 2.2 * p.scale
      for (let t = 0.12; t <= 1; t += 0.06) {
        const x = (1 - t) ** 2 * topX + 2 * (1 - t) * t * cx + t * t * ex
        const y = (1 - t) ** 2 * topY + 2 * (1 - t) * t * cy + t * t * ey
        const len = L * 0.22 * Math.sin(t * Math.PI * 0.9 + 0.2)
        const flut = Math.sin(s * 6 + t * 10 + a0) * 0.12
        for (const side of [-1, 1]) {
          const ang = a + side * (1.1 + flut) + Math.PI * 0.1
          ctx.beginPath()
          ctx.moveTo(x, y)
          ctx.lineTo(x + Math.cos(ang) * len * 0.6, y + Math.abs(Math.sin(ang)) * len + len * 0.2)
          ctx.stroke()
        }
      }
    }
  }

  const draw = (t: number) => {
    const s = t / 1000
    const dt = Math.min(0.05, last ? s - last : 0)
    last = s
    px += (tpx - px) * 0.05
    py += (tpy - py) * 0.05
    const horizon = H * 0.7 + py * 6

    // sky: pale gradient with screentone at the top
    const sky = ctx.createLinearGradient(0, 0, 0, horizon)
    sky.addColorStop(0, '#c9ccd2')
    sky.addColorStop(1, '#fbfbfb')
    ctx.fillStyle = sky
    ctx.fillRect(0, 0, W, H)
    ctx.save()
    ctx.globalAlpha = 0.22
    ctx.fillStyle = tone
    ctx.fillRect(0, 0, W, horizon * 0.35)
    ctx.globalAlpha = 0.1
    ctx.fillRect(0, horizon * 0.35, W, horizon * 0.2)
    ctx.restore()

    // sun glare with slowly turning rays
    const sx = W * 0.3 - px * 10, sy = H * 0.08
    ctx.save()
    ctx.translate(sx, sy)
    ctx.rotate(s * 0.025)
    for (let i = 0; i < 18; i++) {
      ctx.rotate((Math.PI * 2) / 18)
      ctx.fillStyle = `rgba(255,255,255,${i % 2 ? 0.16 : 0.32})`
      ctx.beginPath()
      ctx.moveTo(0, 0)
      ctx.lineTo(Math.max(W, H) * 1.2, -40)
      ctx.lineTo(Math.max(W, H) * 1.2, 40)
      ctx.fill()
    }
    ctx.restore()
    const glow = ctx.createRadialGradient(sx, sy, 0, sx, sy, H * 0.35)
    glow.addColorStop(0, 'rgba(255,255,255,1)')
    glow.addColorStop(1, 'rgba(255,255,255,0)')
    ctx.fillStyle = glow
    ctx.fillRect(0, 0, W, H)

    // clouds
    for (const c of clouds) {
      const span = W + c.w * 2
      const x = ((((c.x * W + s * c.speed * W) % span) + span) % span) - c.w - px * 18 * c.depth
      ctx.globalAlpha = 0.55 + c.depth * 0.45
      ctx.drawImage(c.img, x, c.y * H - py * 8 * c.depth, c.w + 24, c.h + 24)
    }
    ctx.globalAlpha = 1

    // flock crossing now and then
    flock.next -= dt
    if (flock.next <= 0 && flock.x < 0) {
      flock = { x: 0, y: rand(0.12, 0.32), s: rand(0.035, 0.06), n: Math.round(rand(4, 9)), next: rand(10, 20) }
    }
    if (flock.x >= 0) {
      flock.x += flock.s * dt
      ctx.strokeStyle = INK
      ctx.lineWidth = 1.6
      ctx.lineCap = 'round'
      for (let i = 0; i < flock.n; i++) {
        const bx = (flock.x - (i % 3) * 0.018 - Math.floor(i / 3) * 0.03) * W
        const by = (flock.y + ((i % 3) - 1) * 0.02) * H + Math.sin(s * 2 + i) * 4
        const f = Math.sin(s * 9 + i * 1.3) * 5
        ctx.beginPath()
        ctx.moveTo(bx - 10, by - f)
        ctx.quadraticCurveTo(bx - 4, by - 4, bx, by)
        ctx.quadraticCurveTo(bx + 4, by - 4, bx + 10, by - f)
        ctx.stroke()
      }
      if (flock.x > 1.2) flock.x = -1
    }

    // far treeline
    ctx.fillStyle = 'rgba(21,22,27,.28)'
    ctx.beginPath()
    ctx.moveTo(0, horizon)
    for (let i = 0; i < hills.length; i++) {
      ctx.lineTo((i / (hills.length - 1)) * W - px * 6, horizon - 10 - hills[i] * H * 0.03)
    }
    ctx.lineTo(W, horizon)
    ctx.closePath()
    ctx.fill()

    // telephone pole + wires
    const poleX = W * 0.2 - px * 14
    const poleTop = horizon - U * 0.5
    ctx.strokeStyle = INK
    ctx.lineWidth = 9
    ctx.beginPath()
    ctx.moveTo(poleX, horizon + H * 0.05)
    ctx.lineTo(poleX, poleTop)
    ctx.stroke()
    ctx.lineWidth = 5
    for (const [dy, half] of [[0.03, 60], [0.075, 44]] as const) {
      ctx.beginPath()
      ctx.moveTo(poleX - half, poleTop + H * dy)
      ctx.lineTo(poleX + half, poleTop + H * dy)
      ctx.stroke()
    }
    ctx.lineWidth = 1.3
    const swayW = Math.sin(s * 0.7) * 6
    for (const [ox, dy] of [[-56, 0.03], [-20, 0.03], [20, 0.03], [56, 0.03], [-40, 0.075], [40, 0.075]] as const) {
      const y = poleTop + H * dy - 3
      ctx.beginPath()
      ctx.moveTo(-20, y + H * 0.06)
      ctx.quadraticCurveTo((poleX + ox) / 2, y + H * 0.08 + swayW, poleX + ox, y)
      ctx.quadraticCurveTo((poleX + ox + W) / 2, y + H * 0.1 + swayW, W + 20, y - H * 0.02)
      ctx.stroke()
    }

    // palms
    for (const p of palms) drawPalm(p, s, horizon, -px * 26 * p.scale)

    // field base
    const field = ctx.createLinearGradient(0, horizon, 0, H)
    field.addColorStop(0, '#e9eaec')
    field.addColorStop(1, '#f7f7f8')
    ctx.fillStyle = field
    ctx.fillRect(0, horizon, W, H - horizon)

    // grass, bending with the gusts
    ctx.lineCap = 'round'
    for (const b of blades) {
      const depthY = horizon + b.d ** 1.6 * (H - horizon) * 1.05
      const h = b.h * U * (0.35 + b.d * 1.1)
      const x0 = b.x * W - px * (6 + b.d * 30)
      const w = wind(b.x, s) * (0.6 + b.d * 0.6)
      const bend = b.lean + w * 0.7 + Math.sin(s * 2.2 + b.ph) * 0.06
      ctx.strokeStyle = `rgba(21,22,27,${0.15 + b.d * 0.75})`
      ctx.lineWidth = 0.7 + b.d * 1.8
      ctx.beginPath()
      ctx.moveTo(x0, depthY)
      ctx.quadraticCurveTo(x0 + bend * h * 0.25, depthY - h * 0.6, x0 + bend * h * 0.8, depthY - h * (1 - Math.abs(bend) * 0.25))
      ctx.stroke()
    }

    // petals riding the wind
    for (let i = 0; i < petals.length; i++) {
      const p = petals[i]
      const w = wind(p.x, s)
      p.x += (p.vx * (0.5 + w)) * dt
      p.y += (p.vy + Math.sin(s * 1.5 + p.ph) * 0.01) * dt
      p.rot += p.vr * dt
      if (p.x > 1.05 || p.y > 1.05) petals[i] = newPetal(false)
      const x = p.x * W - px * 40, y = p.y * H
      ctx.save()
      ctx.translate(x, y)
      ctx.rotate(p.rot)
      ctx.scale(1, Math.abs(Math.sin(s * 3 + p.ph)) * 0.7 + 0.3)
      ctx.fillStyle = '#fff'
      ctx.strokeStyle = INK
      ctx.lineWidth = 1
      ctx.beginPath()
      ctx.ellipse(0, 0, p.r * 1.5, p.r, 0, 0, Math.PI * 2)
      ctx.fill()
      ctx.stroke()
      ctx.restore()
    }

    // film: soft flicker + a rare vertical scratch
    const flick = 0.03 + Math.sin(s * 23) * 0.015 + (Math.random() < 0.04 ? 0.04 : 0)
    ctx.fillStyle = `rgba(255,255,255,${flick})`
    ctx.fillRect(0, 0, W, H)
    if (Math.random() < 0.03) {
      ctx.fillStyle = 'rgba(21,22,27,.18)'
      ctx.fillRect(Math.random() * W, 0, 1, H)
    }
  }

  const onMove = (e: PointerEvent) => {
    tpx = (e.clientX / innerWidth - 0.5) * 2
    tpy = (e.clientY / innerHeight - 0.5) * 2
  }
  const loop = (t: number) => {
    draw(t)
    raf = requestAnimationFrame(loop)
  }

  resize()
  addEventListener('resize', resize)
  addEventListener('pointermove', onMove)
  if (still) draw(0)
  else raf = requestAnimationFrame(loop)

  return () => {
    removeEventListener('resize', resize)
    removeEventListener('pointermove', onMove)
    cancelAnimationFrame(raf)
  }
}

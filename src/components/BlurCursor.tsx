import { useEffect, useRef } from 'react'

const GHOSTS = 10 // copies in the trail
const STEP_MS = 9 // how far back in time each copy sits

/*
 * Custom cursor with a motion-blur trail: the arrow sits exactly on the pointer,
 * and fading copies follow along the path it took over the last ~90ms, so fast
 * moves smear and slow moves stay crisp. Only for mouse/trackpad.
 */
export function BlurCursor() {
  const root = useRef<HTMLDivElement>(null)

  useEffect(() => {
    const el = root.current!
    const arrows = [...el.children] as HTMLElement[] // [0] = the real cursor, rest = trail
    document.documentElement.classList.add('has-blur-cursor')

    const hist: { x: number; y: number; t: number }[] = []
    let raf = 0
    let visible = false
    let hover = false

    const onMove = (e: PointerEvent) => {
      if (e.pointerType !== 'mouse') return
      // getCoalescedEvents gives the in-between points of fast moves, for a smoother smear
      const pts = e.getCoalescedEvents?.().length ? e.getCoalescedEvents() : [e]
      for (const p of pts) hist.push({ x: p.clientX, y: p.clientY, t: performance.now() })
      if (!visible) {
        visible = true
        el.style.opacity = '1'
      }
      const t = e.target as Element | null
      hover = !!t?.closest?.('a, button, [role="button"]')
    }
    const onLeave = () => {
      visible = false
      el.style.opacity = '0'
    }

    /** Pointer position `ago` ms in the past, interpolated from the history. */
    const at = (now: number, ago: number) => {
      const target = now - ago
      for (let i = hist.length - 1; i > 0; i--) {
        const b = hist[i], a = hist[i - 1]
        if (a.t <= target) {
          const k = b.t === a.t ? 1 : Math.min(1, Math.max(0, (target - a.t) / (b.t - a.t)))
          return { x: a.x + (b.x - a.x) * k, y: a.y + (b.y - a.y) * k }
        }
      }
      return hist[0]
    }

    const tick = () => {
      const now = performance.now()
      while (hist.length > 2 && hist[1].t < now - GHOSTS * STEP_MS - 50) hist.shift()
      if (hist.length) {
        const head = hist[hist.length - 1]
        const tail = at(now, GHOSTS * STEP_MS)
        const speed = Math.hypot(head.x - tail.x, head.y - tail.y) // px over the trail window
        const scale = hover ? 1.12 : 1
        arrows.forEach((a, i) => {
          const p = i === 0 ? head : at(now, i * STEP_MS)
          a.style.transform = `translate3d(${p.x}px, ${p.y}px, 0) scale(${scale})`
          if (i > 0) {
            // trail only shows while moving; fades out along its length
            a.style.opacity = String(Math.min(1, speed / 60) * 0.5 * (1 - i / (GHOSTS + 1)))
          }
        })
        // a touch of blur on the arrow itself at speed
        arrows[0].style.filter = `blur(${Math.min(1.6, speed / 260).toFixed(2)}px) drop-shadow(0 1px 1.5px rgba(0,0,0,.35))`
      }
      raf = requestAnimationFrame(tick)
    }

    addEventListener('pointermove', onMove, { passive: true })
    document.addEventListener('pointerleave', onLeave)
    raf = requestAnimationFrame(tick)
    return () => {
      removeEventListener('pointermove', onMove)
      document.removeEventListener('pointerleave', onLeave)
      cancelAnimationFrame(raf)
      document.documentElement.classList.remove('has-blur-cursor')
    }
  }, [])

  return (
    <div className="blur-cursor" ref={root} aria-hidden="true">
      {Array.from({ length: GHOSTS + 1 }, (_, i) => (
        <svg key={i} className={i ? 'ghost' : 'head'} viewBox="0 0 24 24" width="24" height="24">
          <path d="M3 2v18.2l4.9-4.6 3.4 7.6 3.3-1.5-3.4-7.4H18z" fill="#fff" stroke="#111" strokeWidth="1.4" strokeLinejoin="round" />
        </svg>
      ))}
    </div>
  )
}

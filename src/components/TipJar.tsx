import { useEffect, useLayoutEffect, useRef, useState } from 'react'
import QRCode from 'qrcode'
import { config } from '../config'

/** Copy text, with a fallback for browsers without the async clipboard API. */
async function copyText(text: string) {
  try {
    await navigator.clipboard.writeText(text)
  } catch {
    const ta = Object.assign(document.createElement('textarea'), { value: text })
    document.body.appendChild(ta)
    ta.select()
    document.execCommand('copy')
    ta.remove()
  }
}

/** Tip jar: slides up inside the card with the wallet address, a QR code and a copy button. */
export function TipSheet({ open, onClose }: { open: boolean; onClose: () => void }) {
  const wallets = config.tips
  const [tab, setTab] = useState(0)
  // which way the new coin slides in: 1 = from the right, -1 = from the left
  const [dir, setDir] = useState(1)
  const [qrs, setQrs] = useState<Record<string, string>>({})
  const [copied, setCopied] = useState(false)
  const [pill, setPill] = useState<{ x: number; w: number } | null>(null)
  const ref = useRef<HTMLDivElement>(null)
  const tabsRef = useRef<HTMLDivElement>(null)
  const w = wallets[tab]

  // make every QR up front, so switching coins never shows an empty box mid-animation
  useEffect(() => {
    let alive = true
    Promise.all(
      wallets.map((x) =>
        QRCode.toString(x.address, { type: 'svg', margin: 1, errorCorrectionLevel: 'M', color: { dark: '#101116', light: '#ffffff' } })
          .then((svg) => [x.address, svg] as const)
          .catch(() => [x.address, ''] as const),
      ),
    ).then((list) => alive && setQrs(Object.fromEntries(list)))
    return () => {
      alive = false
    }
  }, [wallets])

  // the highlight pill slides under the selected coin
  useLayoutEffect(() => {
    const b = tabsRef.current?.children[tab + 1] as HTMLElement | undefined
    if (b) setPill({ x: b.offsetLeft, w: b.offsetWidth })
  }, [tab, open])

  const pick = (i: number) => {
    if (i === tab) return
    setDir(i > tab ? 1 : -1)
    setTab(i)
    setCopied(false)
  }
  const onTabKey = (e: React.KeyboardEvent) => {
    const step = e.key === 'ArrowRight' ? 1 : e.key === 'ArrowLeft' ? -1 : 0
    if (!step) return
    e.preventDefault()
    const i = (tab + step + wallets.length) % wallets.length
    pick(i)
    ;(tabsRef.current?.children[i + 1] as HTMLElement | undefined)?.focus()
  }

  // close on Esc or a click outside (the wallet button toggles it itself)
  useEffect(() => {
    if (!open) return
    const onKey = (e: KeyboardEvent) => e.key === 'Escape' && onClose()
    const onDown = (e: PointerEvent) => {
      const t = e.target as Element
      if (!ref.current?.contains(t) && !t.closest?.('[aria-label="Tip jar"]')) onClose()
    }
    addEventListener('keydown', onKey)
    addEventListener('pointerdown', onDown)
    return () => {
      removeEventListener('keydown', onKey)
      removeEventListener('pointerdown', onDown)
    }
  }, [open, onClose])

  const copy = () =>
    copyText(w.address).then(() => {
      setCopied(true)
      setTimeout(() => setCopied(false), 1600)
    })

  return (
    <div className={`tip-sheet${open ? ' is-open' : ''}`} ref={ref} role="dialog" aria-label="Tip jar" aria-hidden={!open} inert={!open}>
      <div className="tip-head">
        <h3>tip jar ♡</h3>
        <button type="button" className="tip-close" onClick={onClose} aria-label="Close tip jar">×</button>
      </div>
      {wallets.length > 1 && (
        <div className="tip-tabs" role="tablist" ref={tabsRef} onKeyDown={onTabKey}>
          <span className="tip-pill" aria-hidden="true" style={pill ? { translate: `${pill.x}px 0`, width: pill.w } : { opacity: 0 }} />
          {wallets.map((x, i) => (
            <button key={x.coin + x.address} type="button" role="tab" aria-selected={i === tab} tabIndex={i === tab ? 0 : -1} onClick={() => pick(i)}>
              {x.coin}
            </button>
          ))}
        </div>
      )}
      {/* keyed by coin: remounts on switch, which plays the slide-in */}
      <div className="tip-body" key={w.coin + w.address} style={{ '--dir': dir } as React.CSSProperties}>
        <div className="tip-qr" aria-label={`QR code for the ${w.coin} address`} role="img" dangerouslySetInnerHTML={{ __html: qrs[w.address] ?? '' }} />
        <p className="tip-addr">{w.address}</p>
        {w.network && <p className="tip-net">{w.network}</p>}
      </div>
      <button type="button" className="tip-copy" onClick={copy}>
        <span key={copied ? 'done' : w.coin} className="tip-copy-label">{copied ? 'copied ♡' : `copy ${w.coin} address`}</span>
      </button>
    </div>
  )
}

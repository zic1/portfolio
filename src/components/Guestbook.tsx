import { useEffect, useRef, useState } from 'react'
import { config } from '../config'
import { ago } from '../lanyard'
import { EmojiText } from './Emoji'

/** The live worker, or the local test server while developing. Empty = guestbook off. */
export const GUESTBOOK_URL = config.guestbook.url || (import.meta.env.DEV ? 'http://127.0.0.1:8787' : '')

interface Message {
  id: number
  name: string
  text: string
  at: number
}

const MAX_NAME = 24
const MAX_TEXT = 140
const NAME_KEY = 'guestbook-name'

export function Guestbook({ open, onClose }: { open: boolean; onClose: () => void }) {
  const [messages, setMessages] = useState<Message[] | null>(null)
  const [failed, setFailed] = useState(false)
  const [name, setName] = useState(() => localStorage.getItem(NAME_KEY) || '')
  const [text, setText] = useState('')
  const [trap, setTrap] = useState('')
  const [sending, setSending] = useState(false)
  const [note, setNote] = useState<{ ok: boolean; msg: string } | null>(null)
  const [fresh, setFresh] = useState<number | null>(null)
  const textRef = useRef<HTMLTextAreaElement>(null)
  const now = Date.now()

  // load when opened, and refresh every 20s while open
  useEffect(() => {
    if (!open) return
    let alive = true
    const load = () =>
      fetch(`${GUESTBOOK_URL}/messages`)
        .then((r) => (r.ok ? r.json() : Promise.reject()))
        .then((m: Message[]) => {
          if (!alive) return
          setMessages(m)
          setFailed(false)
        })
        .catch(() => alive && setFailed(true))
    load()
    const id = setInterval(load, 20_000)
    const t = setTimeout(() => textRef.current?.focus({ preventScroll: true }), 350)
    return () => {
      alive = false
      clearInterval(id)
      clearTimeout(t)
    }
  }, [open])

  useEffect(() => {
    if (!open) return
    const onKey = (e: KeyboardEvent) => e.key === 'Escape' && onClose()
    addEventListener('keydown', onKey)
    return () => removeEventListener('keydown', onKey)
  }, [open, onClose])

  const send = async (e: React.FormEvent) => {
    e.preventDefault()
    if (!text.trim() || sending) return
    setSending(true)
    setNote(null)
    try {
      const res = await fetch(`${GUESTBOOK_URL}/messages`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ name, text, website: trap }),
      })
      const data = await res.json().catch(() => ({}))
      if (!res.ok) {
        setNote({ ok: false, msg: data.error || 'couldnt send, try again' })
      } else {
        localStorage.setItem(NAME_KEY, name)
        setText('')
        if (data.messages) {
          setMessages(data.messages)
          setFresh(data.messages[0]?.id ?? null)
        }
        setNote({ ok: true, msg: 'signed, ty ♡' })
      }
    } catch {
      setNote({ ok: false, msg: 'guestbook is offline rn' })
    }
    setSending(false)
  }

  return (
    <aside className={`guestbook${open ? ' is-open' : ''}`} aria-label="Guestbook" aria-hidden={!open} inert={!open}>
      <header className="gb-head">
        <h2>guestbook</h2>
        {messages && <span className="gb-count">{messages.length}{messages.length >= 50 ? '+' : ''}</span>}
        <button className="gb-close" onClick={onClose} aria-label="Close guestbook">×</button>
      </header>

      <form className="gb-form" onSubmit={send}>
        <input
          className="gb-name"
          value={name}
          onChange={(e) => setName(e.target.value.slice(0, MAX_NAME))}
          placeholder="name (optional)"
          aria-label="Your name"
          autoComplete="nickname"
        />
        <div className="gb-text-wrap">
          <textarea
            ref={textRef}
            value={text}
            onChange={(e) => setText(e.target.value.slice(0, MAX_TEXT))}
            onKeyDown={(e) => {
              if (e.key === 'Enter' && !e.shiftKey) {
                e.preventDefault()
                e.currentTarget.form?.requestSubmit()
              }
            }}
            placeholder="leave a message…"
            aria-label="Message"
            rows={2}
          />
          <span className={`gb-left${text.length > MAX_TEXT - 20 ? ' is-low' : ''}`}>{MAX_TEXT - text.length}</span>
        </div>
        {/* trap for bots: hidden from people, bots fill it in */}
        <input className="gb-trap" value={trap} onChange={(e) => setTrap(e.target.value)} tabIndex={-1} autoComplete="off" aria-hidden="true" name="website" />
        <div className="gb-send-row">
          {note && <span className={`gb-note${note.ok ? ' ok' : ''}`}>{note.msg}</span>}
          <button className="gb-send" disabled={!text.trim() || sending}>{sending ? 'sending…' : 'sign'}</button>
        </div>
      </form>

      <ol className="gb-list">
        {failed && !messages && <li className="gb-empty">guestbook is offline rn</li>}
        {!failed && !messages && <li className="gb-empty">loading…</li>}
        {messages?.length === 0 && <li className="gb-empty">no messages yet, be the first</li>}
        {messages?.map((m) => (
          <li key={m.id} className={m.id === fresh ? 'is-fresh' : undefined}>
            <p className="gb-meta">
              <b><EmojiText text={m.name} /></b>
              <span>{ago(now - m.at)}</span>
            </p>
            <p className="gb-msg"><EmojiText text={m.text} /></p>
          </li>
        ))}
      </ol>
    </aside>
  )
}

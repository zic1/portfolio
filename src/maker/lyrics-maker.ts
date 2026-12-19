/*
 * Lyrics maker (dev server only): http://localhost:5173/tools/lyrics-maker.html
 * Load a SoundCloud song or playlist, paste lyrics, tap space on each line, save the .lrc into public/lyrics/.
 */
import { findLyrics, localLyricsName, parseLrc, type LyricLine } from '../lyrics'

// ── SoundCloud widget API (loaded by a <script> tag in the page) ─────────
interface ScSound {
  id: number
  title?: string
  duration?: number // ms
  permalink_url?: string
  user?: { username?: string }
}
interface ScWidget {
  bind(ev: string, cb: (d?: { currentPosition?: number }) => void): void
  play(): void
  pause(): void
  toggle(): void
  seekTo(ms: number): void
  skip(i: number): void
  getPosition(cb: (ms: number) => void): void
  getCurrentSound(cb: (s: ScSound | null) => void): void
  getCurrentSoundIndex(cb: (i: number) => void): void
  getSounds(cb: (s: ScSound[]) => void): void
}
declare const SC: {
  Widget: ((el: HTMLIFrameElement) => ScWidget) & {
    Events: Record<'READY' | 'PLAY' | 'PAUSE' | 'FINISH' | 'SEEK' | 'PLAY_PROGRESS', string>
  }
}

const $ = <T extends HTMLElement = HTMLElement>(id: string) => document.getElementById(id) as T

// ── state ────────────────────────────────────────────────────────────────
interface Line {
  text: string
  t: number | null // seconds
}
let widget: ScWidget | null = null
let sound: ScSound | null = null
let fileName = ''
let lines: Line[] = []
let cursor = 0 // next line to stamp
let selected = -1 // line that [ ] nudges
let syncing = false

// position: last value the player reported + time since, while playing
let lastPos = 0
let lastAt = performance.now()
let playing = false
const pos = () => lastPos + (playing ? (performance.now() - lastAt) / 1000 : 0)
const setPos = (ms: number) => {
  lastPos = ms / 1000
  lastAt = performance.now()
}

const clock = (s: number) => {
  const m = Math.floor(s / 60)
  return `${m}:${(s - m * 60).toFixed(1).padStart(4, '0')}`
}
const lrcTime = (s: number) => {
  const m = Math.floor(s / 60)
  return `${String(m).padStart(2, '0')}:${(s - m * 60).toFixed(2).padStart(5, '0')}`
}

// ── checking what already exists ─────────────────────────────────────────
async function localFile(name: string): Promise<LyricLine[] | null> {
  const res = await fetch(`/lyrics/${name}?t=${Date.now()}`).catch(() => null)
  if (!res?.ok || (res.headers.get('content-type') || '').includes('html')) return null
  const l = parseLrc(await res.text())
  return l.length ? l : null
}

type Status = 'mine' | 'online' | 'missing'
async function status(s: ScSound): Promise<Status> {
  const url = s.permalink_url || ''
  const name = localLyricsName(url)
  if (name && (await localFile(name))) return 'mine'
  const online = await findLyrics({ title: s.title || '', artist: s.user?.username || '', url: '', duration: (s.duration || 0) / 1000 }).catch(() => null)
  return online ? 'online' : 'missing'
}
const statusText: Record<Status, string> = {
  mine: '✓ you made this',
  online: '✓ found online, no need',
  missing: 'no lyrics yet',
}

// ── loading a song / playlist ────────────────────────────────────────────
$('load').addEventListener('submit', (e) => {
  e.preventDefault()
  const url = $<HTMLInputElement>('url').value.trim()
  if (!/soundcloud\.com\//.test(url)) return alert('that needs to be a soundcloud link')
  loadPlayer(url.split('?')[0])
})

function loadPlayer(url: string) {
  const slot = $('player-slot')
  slot.innerHTML = ''
  const iframe = document.createElement('iframe')
  iframe.allow = 'autoplay'
  iframe.src = `https://w.soundcloud.com/player/?url=${encodeURIComponent(url)}&auto_play=false&visual=false&show_comments=false&hide_related=true&show_teaser=false`
  slot.appendChild(iframe)
  $('playlist').hidden = true
  $('song').hidden = true
  // a fresh load always starts over
  sound = null
  syncing = false
  $('step-sync').hidden = true
  $('step-text').hidden = true

  const w = SC.Widget(iframe)
  widget = w
  const E = SC.Widget.Events
  w.bind(E.READY, () => {
    w.getSounds((list) => {
      if (list.length > 1) showPlaylist(list)
      pickCurrent()
    })
  })
  w.bind(E.PLAY_PROGRESS, (d) => setPos(d?.currentPosition ?? 0))
  w.bind(E.SEEK, (d) => setPos(d?.currentPosition ?? 0))
  w.bind(E.PLAY, () => {
    playing = true
    lastAt = performance.now()
    $('play').textContent = '❚❚ pause'
    // the player moved to another track of the playlist on its own
    w.getCurrentSound((s) => s && sound && s.id !== sound.id && pickCurrent())
  })
  w.bind(E.PAUSE, () => {
    w.getPosition((ms) => setPos(ms))
    playing = false
    $('play').textContent = '▶ play'
  })
  w.bind(E.FINISH, () => {
    playing = false
    $('play').textContent = '▶ play'
  })
}

function showPlaylist(list: ScSound[]) {
  const ol = $('playlist')
  ol.hidden = false
  ol.innerHTML = ''
  list.forEach((s, i) => {
    const li = document.createElement('li')
    li.dataset.id = String(s.id)
    li.innerHTML = `<span class="i">${i + 1}</span><span class="t"></span><span class="s">${s.title ? 'checking…' : ''}</span>`
    li.querySelector('.t')!.textContent = s.title ? `${s.title} — ${s.user?.username ?? ''}` : 'track (loads when you click it)'
    li.addEventListener('click', () => {
      widget?.skip(i)
      setTimeout(() => widget?.pause(), 400)
    })
    ol.appendChild(li)
  })
  // check them one by one, to be gentle with the lyrics site
  ;(async () => {
    for (const s of list) {
      if (!s.title) continue
      const st = await status(s)
      const el = ol.querySelector<HTMLElement>(`li[data-id="${s.id}"] .s`)
      if (el) {
        el.textContent = statusText[st]
        el.className = `s ${st === 'missing' ? 'bad' : 'good'}`
      }
    }
  })()
}

function pickCurrent() {
  widget?.getCurrentSound(async (s) => {
    if (!s) return
    if (sound?.id === s.id && syncing) return
    sound = s
    fileName = localLyricsName(s.permalink_url || '') || 'song.lrc'
    document.querySelectorAll('#playlist li').forEach((li) => li.classList.toggle('is-current', (li as HTMLElement).dataset.id === String(s.id)))
    const row = document.querySelector<HTMLElement>(`#playlist li[data-id="${s.id}"] .t`)
    if (row) row.textContent = `${s.title} — ${s.user?.username ?? ''}`

    $('song').hidden = false
    $('song-title').textContent = s.title || ''
    $('song-artist').textContent = s.user?.username || ''
    $('song-file').textContent = `public/lyrics/${fileName}`
    const st = $('song-status')
    st.textContent = 'checking…'
    st.className = 'status'

    syncing = false
    $('step-sync').hidden = true
    $('step-text').hidden = false
    $<HTMLTextAreaElement>('text').value = ''
    lines = []

    const mine = await localFile(fileName)
    if (mine) {
      st.textContent = '✓ you already made this one, loaded it so you can fix it'
      st.className = 'status good'
      lines = mine.map((l) => ({ text: l.text, t: l.t }))
      $<HTMLTextAreaElement>('text').value = mine.filter((l) => l.text).map((l) => l.text).join('\n')
      startSync(true)
      return
    }
    const online = await status(s)
    if (online === 'online') {
      st.textContent = '✓ the lyrics site already has this, it shows on your card by itself. you can still make your own (yours wins)'
      st.className = 'status good'
    } else {
      st.textContent = 'no lyrics found anywhere, paste them below'
      st.className = 'status warn'
    }
  })
}

// ── syncing ──────────────────────────────────────────────────────────────
$('start').addEventListener('click', () => startSync(false))

function startSync(keepTimes: boolean) {
  if (!keepTimes) {
    lines = $<HTMLTextAreaElement>('text')
      .value.split(/\r?\n/)
      .map((t) => t.trim())
      .filter(Boolean)
      .map((text) => ({ text, t: null }))
    if (!lines.length) return alert('paste the lyrics first')
  }
  cursor = keepTimes ? lines.length : 0
  selected = -1
  syncing = true
  $('step-sync').hidden = false
  $('save-status').textContent = ''
  render()
  if (!keepTimes) {
    widget?.seekTo(0)
    setPos(0)
    $('step-sync').scrollIntoView({ behavior: 'smooth', block: 'start' })
  }
}

function render() {
  const ol = $('lines')
  ol.innerHTML = ''
  const now = pos()
  const playingIdx = currentIdx(now)
  lines.forEach((l, i) => {
    const li = document.createElement('li')
    li.className = [l.text ? '' : 'is-gap', i === cursor ? 'is-next' : '', i === playingIdx ? 'is-playing' : '', i === selected ? 'is-selected' : '', l.t != null ? 'is-done' : '']
      .filter(Boolean)
      .join(' ')
    li.innerHTML = `<span class="t">${l.t != null ? clock(l.t) : '–'}</span><span class="x"></span>`
    li.querySelector('.x')!.textContent = l.text || '♪ (gap)'
    li.addEventListener('click', () => {
      selected = i
      if (l.t != null) {
        widget?.seekTo(Math.max(0, l.t - 1) * 1000)
        setPos(Math.max(0, l.t - 1) * 1000)
      }
      render()
    })
    ol.appendChild(li)
  })
  const next = ol.children[cursor] as HTMLElement | undefined
  next?.scrollIntoView({ block: 'nearest' })
}

/** index of the stamped line being sung at `t` */
function currentIdx(t: number) {
  let idx = -1
  let best = -Infinity
  lines.forEach((l, i) => {
    if (l.t != null && l.t <= t && l.t >= best) {
      best = l.t
      idx = i
    }
  })
  return idx
}

const offset = () => Math.max(0, Number($<HTMLInputElement>('offset').value) || 0)

document.addEventListener('keydown', (e) => {
  if (!syncing) return
  const tag = (e.target as HTMLElement).tagName
  if (tag === 'INPUT' || tag === 'TEXTAREA') return

  if (e.code === 'Space') {
    e.preventDefault()
    if (cursor < lines.length) {
      lines[cursor].t = Math.max(0, pos() - offset())
      selected = cursor
      cursor++
      render()
    }
  } else if (e.key === 'Enter') {
    e.preventDefault()
    lines.splice(cursor, 0, { text: '', t: Math.max(0, pos() - offset()) })
    selected = cursor
    cursor++
    render()
  } else if (e.key === 'Backspace' || e.key === 'ArrowLeft') {
    e.preventDefault()
    if (cursor === 0) return
    cursor--
    const back = lines[cursor]
    if (!back.text) lines.splice(cursor, 1)
    else back.t = null
    // jump back a bit before the line before it, so you can tap it again
    const prev = [...lines.slice(0, cursor)].reverse().find((l) => l.t != null)
    const to = Math.max(0, (prev?.t ?? 0) - 0.5)
    widget?.seekTo(to * 1000)
    setPos(to * 1000)
    selected = cursor - 1
    render()
  } else if (e.key === '[' || e.key === ']') {
    e.preventDefault()
    const l = lines[selected]
    if (l?.t != null) {
      l.t = Math.max(0, +(l.t + (e.key === ']' ? 0.1 : -0.1)).toFixed(2))
      render()
    }
  } else if (e.key === 'p' || e.key === 'k') {
    e.preventDefault()
    widget?.toggle()
  }
})

$('play').addEventListener('click', () => widget?.toggle())
$('restart').addEventListener('click', () => {
  widget?.seekTo(0)
  setPos(0)
  widget?.play()
})

// live preview, like the card
let lastShown = -2
function tick() {
  if (syncing) {
    const t = pos()
    $('clock').textContent = clock(t)
    const i = currentIdx(t)
    if (i !== lastShown) {
      lastShown = i
      const stamped = lines.map((l, k) => ({ ...l, k })).filter((l) => l.t != null).sort((a, b) => a.t! - b.t!)
      const at = stamped.findIndex((l) => l.k === i)
      $('pv-now').textContent = i >= 0 ? lines[i].text || '♪' : '♪'
      $('pv-next').textContent = stamped[at + 1]?.text || '\u00a0'
      document.querySelectorAll('#lines li').forEach((li, k) => li.classList.toggle('is-playing', k === i))
    }
  }
  requestAnimationFrame(tick)
}
requestAnimationFrame(tick)

// ── saving ───────────────────────────────────────────────────────────────
function toLrc() {
  const stamped = lines.filter((l) => l.t != null).sort((a, b) => a.t! - b.t!)
  const head = [`[ti:${sound?.title ?? ''}]`, `[ar:${sound?.user?.username ?? ''}]`]
  if (sound?.duration) head.push(`[length:${lrcTime(sound.duration / 1000).slice(0, 5)}]`)
  return [...head, ...stamped.map((l) => `[${lrcTime(l.t!)}]${l.text}`)].join('\n') + '\n'
}

function checkReady() {
  const missing = lines.filter((l) => l.t == null).length
  if (missing === lines.length) {
    alert('tap along first')
    return false
  }
  if (missing) return confirm(`${missing} line(s) aren't timed yet and will be left out. save anyway?`)
  return true
}

$('save').addEventListener('click', async () => {
  if (!checkReady()) return
  const st = $('save-status')
  try {
    const res = await fetch('/__save-lyrics', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ name: fileName, lrc: toLrc() }),
    })
    if (!res.ok) throw new Error(await res.text())
    const { path } = await res.json()
    st.textContent = `✓ saved ${path}, commit + push to put it online`
    st.className = 'status good'
    const row = document.querySelector<HTMLElement>(`#playlist li[data-id="${sound?.id}"] .s`)
    if (row) {
      row.textContent = statusText.mine
      row.className = 's good'
    }
  } catch (err) {
    st.textContent = `couldn't save (${err instanceof Error ? err.message : err}). is the dev server running? use download instead`
    st.className = 'status bad'
  }
})

$('download').addEventListener('click', () => {
  if (!checkReady()) return
  const a = document.createElement('a')
  a.href = URL.createObjectURL(new Blob([toLrc()], { type: 'text/plain' }))
  a.download = fileName
  a.click()
  URL.revokeObjectURL(a.href)
})

// Space on a focused button would also "click" it (e.g. pause the song) – keep focus off buttons while syncing.
document.addEventListener('click', (e) => {
  const b = (e.target as HTMLElement).closest('button')
  if (b && syncing) b.blur()
})
document.addEventListener('keyup', (e) => {
  if (syncing && e.code === 'Space' && (e.target as HTMLElement).tagName === 'BUTTON') e.preventDefault()
})

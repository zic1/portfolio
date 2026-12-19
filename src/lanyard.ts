/*
 * Live Discord presence via Lanyard (https://github.com/Phineas/lanyard).
 * Lanyard only tracks users who are in its Discord server: discord.gg/lanyard
 * Until you join, the card falls back to the values in config.ts.
 */
import { useEffect, useState } from 'react'

export interface LanyardActivity {
  id?: string
  type: number // 0 playing, 1 streaming, 2 listening, 3 watching, 4 custom status, 5 competing
  name: string
  details?: string
  state?: string
  application_id?: string
  timestamps?: { start?: number; end?: number }
  assets?: { large_image?: string; large_text?: string; small_image?: string; small_text?: string }
  emoji?: { name: string; id?: string; animated?: boolean }
}

export interface LanyardPresence {
  discord_status: 'online' | 'idle' | 'dnd' | 'offline'
  discord_user: {
    id: string
    username: string
    global_name?: string | null
    display_name?: string | null
    avatar: string | null
    public_flags?: number
    avatar_decoration_data?: { asset: string; sku_id?: string } | null
    primary_guild?: { identity_guild_id?: string; identity_enabled?: boolean; tag?: string; badge?: string } | null
  }
  activities: LanyardActivity[]
  /** Your Lanyard key-value store. `soundcloud` is written by tools/soundcloud-now-playing.user.js. */
  kv?: Record<string, string>
  listening_to_spotify: boolean
  spotify: {
    song: string
    artist: string
    album: string
    album_art_url: string | null
    track_id: string | null
    timestamps: { start: number; end: number }
  } | null
}

const CDN = 'https://cdn.discordapp.com'

export const avatarUrl = (u: LanyardPresence['discord_user']) =>
  u.avatar
    ? `${CDN}/avatars/${u.id}/${u.avatar}.${u.avatar.startsWith('a_') ? 'gif' : 'webp'}?size=256`
    : `${CDN}/embed/avatars/${Number((BigInt(u.id) >> 22n) % 6n)}.png`

/** The avatar "frame". passthrough=true keeps animated decorations animated. */
export const decorationUrl = (asset: string) => `${CDN}/avatar-decoration-presets/${asset}.png?size=240&passthrough=true`

export const serverTagBadgeUrl = (guildId: string, badge: string) => `${CDN}/clan-badges/${guildId}/${badge}.png?size=32`

export function activityImage(a: LanyardActivity): string | undefined {
  const img = a.assets?.large_image
  if (!img) return a.application_id ? `${CDN}/app-icons/${a.application_id}/icon.png` : undefined
  if (img.startsWith('mp:')) return `https://media.discordapp.net/${img.slice(3)}`
  if (img.startsWith('spotify:')) return `https://i.scdn.co/image/${img.slice(8)}`
  return a.application_id ? `${CDN}/app-assets/${a.application_id}/${img}.png` : undefined
}

export const emojiUrl = (e: NonNullable<LanyardActivity['emoji']>) =>
  e.id ? `${CDN}/emojis/${e.id}.${e.animated ? 'gif' : 'webp'}?size=48` : undefined

/** Public profile badges carried in public_flags (Nitro and boosts are not public). */
export const flagBadges: { bit: number; name: string; icon: string }[] = [
  { bit: 1 << 0, name: 'Discord Staff', icon: '5e74e9b61934fc1f67c65515d1f7e60d' },
  { bit: 1 << 1, name: 'Partnered Server Owner', icon: '3f9748e53446a137a052f3454e2de41e' },
  { bit: 1 << 2, name: 'HypeSquad Events', icon: 'bf01d1073931f921909045f3a39fd264' },
  { bit: 1 << 3, name: 'Bug Hunter', icon: '2717692c7dca7289b35297368a940dd0' },
  { bit: 1 << 6, name: 'HypeSquad Bravery', icon: '8a88d63823d8a71cd5e390baa45efa02' },
  { bit: 1 << 7, name: 'HypeSquad Brilliance', icon: '011940fd013da3f7fb926e4a1cd2e618' },
  { bit: 1 << 8, name: 'HypeSquad Balance', icon: '3aa41de486fa12454c3761e8e223442e' },
  { bit: 1 << 9, name: 'Early Supporter', icon: '7060786766c9c840eb3019e725d2b358' },
  { bit: 1 << 14, name: 'Bug Hunter Gold', icon: '848f79194d4be5ff5f81505cbd0ce1e6' },
  { bit: 1 << 17, name: 'Early Verified Bot Developer', icon: '6df5892e0f35b051f8b61eace34f4967' },
  { bit: 1 << 18, name: 'Moderator Programs Alumni', icon: 'fee1624003e2fee35cb398e125dc479b' },
  { bit: 1 << 22, name: 'Active Developer', icon: '6bdc42827a38498929a4920da12695d9' },
].map((b) => ({ ...b, icon: `${CDN}/badge-icons/${b.icon}.png` }))

export interface LiveListen {
  title: string
  artist: string
  url: string
  artwork: string
  playing: boolean
  /** seconds, at the moment `at` */
  position: number
  duration: number
  /** ms epoch when the userscript sent it */
  at: number
}

/** When you were last seen online (written by the userscript only while Discord shows you online/idle/dnd). */
export function lastSeen(p: LanyardPresence | null): number | null {
  const v = Number(p?.kv?.seen)
  return Number.isFinite(v) && v > 0 ? v : null
}

/** "just now", "5m ago", "3h ago", "2d ago" */
export function ago(ms: number) {
  const m = Math.floor(ms / 60_000)
  if (m < 1) return 'just now'
  if (m < 60) return `${m}m ago`
  const h = Math.floor(m / 60)
  if (h < 24) return `${h}h ago`
  const d = Math.floor(h / 24)
  return d < 30 ? `${d}d ago` : 'a while ago'
}

/** How long a "playing" report counts without a heartbeat (the script beats every 30s). */
const STALE_PLAYING_MS = 75_000
/** How long to keep showing a paused track. */
const STALE_PAUSED_MS = 10 * 60_000

/** What you're listening to on SoundCloud right now, from the KV store; null if nothing recent. */
export function liveListen(p: LanyardPresence | null, now: number): (LiveListen & { pos: number }) | null {
  const raw = p?.kv?.soundcloud
  if (!raw) return null
  let s: LiveListen
  try {
    s = JSON.parse(raw)
  } catch {
    return null
  }
  if (!s.title) return null
  const age = now - s.at
  if (age > (s.playing ? STALE_PLAYING_MS : STALE_PAUSED_MS)) return null
  const pos = s.playing ? Math.min(s.duration || Infinity, s.position + Math.max(0, age) / 1000) : s.position
  return { ...s, pos }
}

/** Subscribes to a user's presence over Lanyard's WebSocket; reconnects on drop. */
export function useLanyard(userId: string | undefined) {
  const [presence, setPresence] = useState<LanyardPresence | null>(null)

  useEffect(() => {
    if (!userId) return
    let ws: WebSocket | null = null
    let beat = 0
    let retry = 0
    let retryTimer = 0
    let closed = false

    const connect = () => {
      ws = new WebSocket('wss://api.lanyard.rest/socket')
      ws.onmessage = (ev) => {
        const msg = JSON.parse(ev.data)
        if (msg.op === 1) {
          ws!.send(JSON.stringify({ op: 2, d: { subscribe_to_id: userId } }))
          clearInterval(beat)
          beat = window.setInterval(() => ws?.readyState === 1 && ws.send(JSON.stringify({ op: 3 })), msg.d.heartbeat_interval)
          retry = 0
        } else if (msg.op === 0 && (msg.t === 'INIT_STATE' || msg.t === 'PRESENCE_UPDATE')) {
          // An unmonitored user comes back as an empty object.
          if (msg.d && msg.d.discord_user) setPresence(msg.d)
        }
      }
      ws.onclose = () => {
        clearInterval(beat)
        if (closed) return
        retryTimer = window.setTimeout(connect, Math.min(30000, 1000 * 2 ** retry++))
      }
    }
    connect()

    return () => {
      closed = true
      clearInterval(beat)
      clearTimeout(retryTimer)
      ws?.close()
    }
  }, [userId])

  return presence
}

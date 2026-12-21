import { useEffect, useState } from 'react'
import { asset } from './asset'
import type { LiveListen } from './lanyard'

/** One timed lyric line. `t` is seconds from the start of the song. */
export interface LyricLine {
  t: number
  text: string
}

/** Parses an .lrc file: "[01:23.45] some words". A line can carry several timestamps. */
export function parseLrc(lrc: string): LyricLine[] {
  const out: LyricLine[] = []
  for (const raw of lrc.split(/\r?\n/)) {
    const stamps = [...raw.matchAll(/\[(\d+):(\d+(?:\.\d+)?)\]/g)]
    if (!stamps.length) continue
    const text = raw.replace(/\[[^\]]*\]/g, '').trim()
    for (const m of stamps) out.push({ t: Number(m[1]) * 60 + Number(m[2]), text })
  }
  return out.sort((a, b) => a.t - b.t)
}

/**
 * SoundCloud titles are messy: "Artist - Song (prod. someone) [official video]".
 * Returns the cleaned song name, plus the artist if the title had one in front.
 */
function cleanTitle(title: string, artist: string) {
  let t = title
  let a = artist
  const dash = t.match(/^(.+?)\s+[-–—]\s+(.+)$/)
  if (dash) {
    a = dash[1]
    t = dash[2]
  }
  const junk = /\s*[([](?:[^)\]]*?(?:prod|official|video|audio|lyric|visuali[sz]er|music video|mv|hq|free dl|out now)[^)\]]*)[)\]]/gi
  t = t.replace(junk, '').replace(/\s+(?:ft|feat)\.?\s.+$/i, '').trim()
  return { title: t, artist: a.trim() }
}

/**
 * Your own lyrics for songs the lyrics site doesn't have.
 * Put an .lrc file in public/lyrics/, named after the song's SoundCloud link:
 * soundcloud.com/zooweeyy/i-cant-swim → public/lyrics/zooweeyy_i-cant-swim.lrc
 */
export function localLyricsName(url: string) {
  try {
    return new URL(url).pathname.replace(/^\/+|\/+$/g, '').replace(/\//g, '_') + '.lrc'
  } catch {
    return null
  }
}

interface LrclibTrack {
  trackName: string
  artistName: string
  duration: number
  instrumental: boolean
  syncedLyrics: string | null
}

const API = 'https://lrclib.net/api'
const norm = (s: string) => s.toLowerCase().normalize('NFKD').replace(/[^\p{L}\p{N}]+/gu, '')

/** Only accept a result that is really this song: same artist, and (if known) about the same length. */
function matches(r: LrclibTrack, artist: string, duration: number) {
  if (!r.syncedLyrics || r.instrumental) return false
  const a = norm(artist)
  const ra = norm(r.artistName)
  if (a && !(ra.includes(a) || a.includes(ra))) return false
  return !duration || Math.abs(r.duration - duration) <= 4
}

export async function findLyrics(song: Pick<LiveListen, 'title' | 'artist' | 'url' | 'duration'>): Promise<LyricLine[] | null> {
  // 1. your own file
  const local = localLyricsName(song.url)
  // the wallpaper build carries its .lrc files inline (it can't fetch from disk)
  const inline = local ? (window as { __LYRICS__?: Record<string, string> }).__LYRICS__?.[local] : undefined
  if (inline) {
    const lines = parseLrc(inline)
    if (lines.length) return lines
  }
  if (local) {
    const res = await fetch(asset(`lyrics/${local}`)).catch(() => null)
    if (res?.ok && !(res.headers.get('content-type') || '').includes('html')) {
      const lines = parseLrc(await res.text())
      if (lines.length) return lines
    }
  }

  // 2. lrclib.net (free, no key). Try the title as-is and cleaned up.
  const tries = [{ title: song.title, artist: song.artist }, cleanTitle(song.title, song.artist)]
  const seen = new Set<string>()
  for (const q of tries) {
    const key = q.title + '|' + q.artist
    if (!q.title || seen.has(key)) continue
    seen.add(key)
    const params = new URLSearchParams({ track_name: q.title })
    if (q.artist) params.set('artist_name', q.artist)
    const res = await fetch(`${API}/search?${params}`).catch(() => null)
    if (!res?.ok) continue
    const list = (await res.json()) as LrclibTrack[]
    const hit = list.find((r) => matches(r, q.artist, song.duration))
    if (hit?.syncedLyrics) return parseLrc(hit.syncedLyrics)
  }
  return null
}

const cache = new Map<string, Promise<LyricLine[] | null>>()

/** Synced lyrics for the song, or null if none were found (or it's still looking). */
export function useLyrics(song: LiveListen | null) {
  const key = song ? song.url || `${song.artist}|${song.title}` : ''
  const [state, setState] = useState<{ key: string; lines: LyricLine[] | null }>({ key: '', lines: null })

  useEffect(() => {
    if (!song || !key) return
    let alive = true
    if (!cache.has(key)) cache.set(key, findLyrics(song).catch(() => null))
    cache.get(key)!.then((lines) => alive && setState({ key, lines }))
    return () => {
      alive = false
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [key])

  return state.key === key ? state.lines : null
}

/** Index of the line being sung at `pos` seconds, or -1 before the first line. */
export function currentLine(lines: LyricLine[], pos: number) {
  let lo = 0
  let hi = lines.length - 1
  let ans = -1
  while (lo <= hi) {
    const mid = (lo + hi) >> 1
    if (lines[mid].t <= pos) {
      ans = mid
      lo = mid + 1
    } else hi = mid - 1
  }
  return ans
}

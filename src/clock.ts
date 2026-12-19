import { useEffect, useState } from 'react'
import { config } from './config'

/** Your current time in your timezone: the hour (0–23) and a display string. */
function read() {
  const now = new Date()
  const { timezone, hour12 } = config.time
  const hour = Number(new Intl.DateTimeFormat('en-GB', { timeZone: timezone, hour: '2-digit', hour12: false }).format(now)) % 24
  const label = new Intl.DateTimeFormat('en-US', { timeZone: timezone, hour: 'numeric', minute: '2-digit', hour12 })
    .format(now)
    .toLowerCase()
    .replace(/\s+/g, ' ')
  return { hour, label }
}

/** Ticks every 10 seconds, so the minute changes on time without re-rendering every second. */
export function useLocalTime() {
  const [t, setT] = useState(read)
  useEffect(() => {
    const id = setInterval(() => setT(read()), 10_000)
    return () => clearInterval(id)
  }, [])
  return t
}

const override = (() => {
  const q = new URLSearchParams(location.search)
  return q.has('night') ? true : q.has('day') ? false : null
})()

/** Whether night mode is on right now (config + ?night / ?day override). */
export function isNight(hour: number) {
  if (override !== null) return override
  const { mode, from, to } = config.night
  if (mode !== 'auto') return mode === 'always'
  return from > to ? hour >= from || hour < to : hour >= from && hour < to
}

/** A little icon for the time of day. */
export function timeEmoji(hour: number) {
  if (hour >= 22 || hour < 5) return '🌙'
  if (hour < 8) return '🌅'
  if (hour < 18) return '☀️'
  return '🌆'
}

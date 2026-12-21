// ==UserScript==
// @name         SoundCloud → portfolio "now playing"
// @namespace    zic1-portfolio
// @version      1.3.0
// @description  Feeds your site: what you're playing on soundcloud.com, and when you were last online (only while Discord shows you online). Nothing is shown on Discord.
// @match        *://*/*
// @noframes
// @grant        GM_xmlhttpRequest
// @grant        GM_getValue
// @grant        GM_setValue
// @grant        GM_registerMenuCommand
// @grant        unsafeWindow
// @connect      api.lanyard.rest
// @run-at       document-start
// ==/UserScript==

/*
 * Setup (once):
 *  1. In Discord, DM the Lanyard bot (Lanyard#5766) or use the Lanyard server and run /apikey.
 *  2. On soundcloud.com, open the Tampermonkey menu → "Set Lanyard API key" and paste it.
 * Runs on every site only for "last seen": once a minute it asks Lanyard (public, no key) whether
 * Discord shows you online/idle/dnd, and if so saves the time. While you're invisible/offline it saves nothing.
 * The key stays in Tampermonkey's storage on this computer. It is never put on the website.
 */
;(function () {
  'use strict'

  const DISCORD_ID = '1571294342319054900'
  const KV_KEY = 'soundcloud'
  const HEARTBEAT_MS = 30000 // re-send while playing, so the site knows you're still here

  GM_registerMenuCommand('Set Lanyard API key', () => {
    const key = prompt('Paste your Lanyard API key (from /apikey in Discord):', '')
    if (key !== null) GM_setValue('lanyardKey', key.trim())
  })

  // Your site's bio line. Discord doesn't share your About Me, so you set it here instead.
  GM_registerMenuCommand('Set site bio', () => {
    const key = GM_getValue('lanyardKey', '')
    if (!key) return alert('Set your Lanyard API key first.')
    const bio = prompt('New bio for your site (leave empty to hide it):', GM_getValue('lastBio', ''))
    if (bio === null) return
    GM_xmlhttpRequest({
      method: 'PUT',
      url: `https://api.lanyard.rest/v1/users/${DISCORD_ID}/kv/bio`,
      headers: { Authorization: key, 'Content-Type': 'text/plain' },
      data: bio.trim(),
      onload: (r) => {
        if (r.status >= 400) alert(`Lanyard said ${r.status}: ${r.responseText}`)
        else GM_setValue('lastBio', bio.trim())
      },
    })
  })

  // ── last seen ─────────────────────────────────────────────
  // One check per minute across all your tabs (they share the timestamp through GM storage).
  const SEEN_EVERY_MS = 60000
  function seenTick() {
    const key = GM_getValue('lanyardKey', '')
    if (!key || Date.now() - GM_getValue('seenCheckedAt', 0) < SEEN_EVERY_MS) return
    GM_setValue('seenCheckedAt', Date.now()) // claim the slot before the request, so other tabs skip
    GM_xmlhttpRequest({
      method: 'GET',
      url: `https://api.lanyard.rest/v1/users/${DISCORD_ID}`,
      onload: (r) => {
        let status = 'offline'
        try {
          status = JSON.parse(r.responseText).data.discord_status
        } catch {}
        if (status === 'offline') return // invisible or offline: don't give you away
        GM_xmlhttpRequest({
          method: 'PUT',
          url: `https://api.lanyard.rest/v1/users/${DISCORD_ID}/kv/seen`,
          headers: { Authorization: key, 'Content-Type': 'text/plain' },
          data: String(Date.now()),
        })
      },
    })
  }
  setInterval(seenTick, 15000)
  seenTick()

  // Everything below is the SoundCloud tracker; it only runs on soundcloud.com.
  if (location.hostname !== 'soundcloud.com') return

  const q = (s) => document.querySelector(s)

  /*
   * Exact position. The player bar only says whole seconds (rounded down), which made lyrics run up to
   * a second late. So: catch SoundCloud's own <audio> elements as they start playing (this is why the
   * script now runs at document-start, before SoundCloud's code) and read their currentTime.
   */
  const W = typeof unsafeWindow !== 'undefined' ? unsafeWindow : window
  const players = new Set()
  try {
    const proto = W.HTMLMediaElement.prototype
    const realPlay = proto.play
    const hooked = function () {
      players.add(this)
      return realPlay.apply(this, arguments)
    }
    // Firefox keeps page and script apart; exportFunction hands the function over properly there.
    proto.play = typeof exportFunction === 'function' ? exportFunction(hooked, W) : hooked
  } catch (e) {
    console.warn('[now playing] could not hook the audio player, using the bar instead', e)
  }

  /** currentTime of the playing <audio>, if it agrees with the bar (so it's the right one). */
  function audioPosition(barPos) {
    let best = null
    for (const el of players) {
      if (!el.isConnected && el.paused && !el.currentTime) continue
      if (Math.abs(el.currentTime - barPos) > 2.5) continue
      if (!best || (!el.paused && best.paused)) best = el
    }
    return best ? best.currentTime : null
  }

  // Backup if the hook didn't work: note the moment the bar's whole second ticks over,
  // and count from there (good to about a quarter of a second).
  let anchor = null
  let prevBar = -1
  function barPosition(barPos, playing) {
    const now = Date.now()
    if (barPos !== prevBar) {
      anchor = { pos: barPos, at: now }
      prevBar = barPos
    }
    if (!playing || !anchor) return barPos
    return Math.min(barPos + 0.99, anchor.pos + (now - anchor.at) / 1000)
  }

  /** Read the bottom player bar. Falls back to the Media Session metadata SoundCloud sets. */
  function read() {
    const link = q('.playbackSoundBadge__titleLink')
    const md = navigator.mediaSession && navigator.mediaSession.metadata
    if (!link && !md) return null
    const bar = q('.playbackTimeline__progressWrapper')
    const btn = q('.playControls__play')
    const art =
      (md && md.artwork && md.artwork.length && md.artwork[0].src) ||
      ((q('.playbackSoundBadge span.sc-artwork') || {}).style || {}).backgroundImage?.replace(/^url\("?|"?\)$/g, '').replace('-t50x50.', '-t500x500.') ||
      ''
    const playing = !!(btn && btn.classList.contains('playing')) || navigator.mediaSession?.playbackState === 'playing'
    const barPos = bar ? Number(bar.getAttribute('aria-valuenow')) || 0 : 0
    const exact = audioPosition(barPos)
    const position = exact != null ? exact : barPosition(barPos, playing)
    return {
      title: (link && link.getAttribute('title')) || (md && md.title) || '',
      artist: (q('.playbackSoundBadge__lightLink') || {}).title || (md && md.artist) || '',
      url: link ? new URL(link.getAttribute('href'), location.origin).href.split('?')[0] : '',
      artwork: art,
      playing,
      position: Math.round(position * 100) / 100,
      duration: bar ? Number(bar.getAttribute('aria-valuemax')) || 0 : 0,
    }
  }

  let last = null
  let lastSentAt = 0
  let sending = false

  function send(state) {
    const key = GM_getValue('lanyardKey', '')
    if (!key || sending) return
    sending = true
    const payload = { ...state, at: Date.now() }
    GM_xmlhttpRequest({
      method: 'PUT',
      url: `https://api.lanyard.rest/v1/users/${DISCORD_ID}/kv/${KV_KEY}`,
      headers: { Authorization: key, 'Content-Type': 'text/plain' },
      data: JSON.stringify(payload),
      onload: (r) => {
        sending = false
        if (r.status >= 400) console.warn('[now playing] Lanyard said', r.status, r.responseText)
        else {
          last = payload
          lastSentAt = Date.now()
        }
      },
      onerror: () => (sending = false),
    })
  }

  function tick() {
    const s = read()
    if (!s || !s.title) return
    if (!last) return send(s)
    const trackChanged = s.url !== last.url || s.title !== last.title
    const playChanged = s.playing !== last.playing
    // Where we'd expect the song to be if nothing happened since the last send:
    const expected = last.position + (last.playing ? (Date.now() - last.at) / 1000 : 0)
    // positions are exact now, so a smaller jump already counts (fixes drift, e.g. after buffering)
    const seeked = Math.abs(s.position - expected) > 1.5
    const heartbeat = s.playing && Date.now() - lastSentAt > HEARTBEAT_MS
    if (trackChanged || playChanged || seeked || heartbeat) send(s)
  }

  // Checking the page is local and free; requests only go out when something changes.
  setInterval(tick, 250)
  addEventListener('pagehide', () => {
    const s = read()
    if (s && s.playing) send({ ...s, playing: false })
  })
})()

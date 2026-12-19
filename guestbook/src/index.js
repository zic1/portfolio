/*
 * Guestbook for the portfolio page.
 *
 *   GET  /messages  → the latest 50 messages
 *   POST /messages  → { name, text, website }   (website is a hidden trap field: bots fill it, people don't)
 *
 * Messages show right away, after these checks:
 *   - name up to 24 characters (empty = "anon"), message 1–140 characters
 *   - no links
 *   - no slurs (list below; add your own)
 *   - one message per minute and 5 per day from the same visitor
 *   - at most 40 messages from everyone together in 10 minutes (stops floods)
 *
 * Visitor addresses are never stored: only a one-way hash, used for the limits above.
 */

const MAX_NAME = 24
const MAX_TEXT = 140
const LIST = 50

// Matched after squashing spaces/symbols and common look-alike swaps (0→o, 1→i, 3→e, 4→a, 5→s, @→a, $→s).
// Kept to slurs and threats; ordinary swearing is allowed. Add words in lower case.
// BLOCKED_ANYWHERE also catches them hidden inside other words or with spaces between letters.
// BLOCKED_WORDS only match as a whole word, because they're inside innocent words too (spicy, monkeys).
const BLOCKED_ANYWHERE = ['nigg', 'faggot', 'fagot', 'tranny', 'killyourself']
const BLOCKED_WORDS = ['niga', 'nigas', 'retard', 'retards', 'retarded', 'kike', 'kikes', 'chink', 'chinks', 'spic', 'spics', 'kys']

const LINK = /(https?:\/\/|www\.|discord\.gg|\b[a-z0-9-]+\.(com|net|org|gg|io|xyz|ru|ly|me|co|app|link|site|live)\b)/i

function squash(s) {
  return s
    .toLowerCase()
    .normalize('NFKD')
    .replace(/[0@4]/g, (c) => ({ 0: 'o', '@': 'a', 4: 'a' })[c])
    .replace(/1|!|\|/g, 'i')
    .replace(/3/g, 'e')
    .replace(/[5$]/g, 's')
    .replace(/[^a-z]/g, '')
}

function clean(s, max) {
  return String(s ?? '')
    .replace(/[\u0000-\u001f\u007f\u200b-\u200f\u202a-\u202e\u2066-\u2069]/g, '') // control + invisible/bidi characters
    .replace(/\s+/g, ' ')
    .trim()
    .slice(0, max)
}

async function hash(s) {
  const buf = await crypto.subtle.digest('SHA-256', new TextEncoder().encode(s))
  return [...new Uint8Array(buf)].map((b) => b.toString(16).padStart(2, '0')).join('').slice(0, 32)
}

function cors(req, env) {
  const origin = req.headers.get('Origin') || ''
  const allowed = (env.ALLOWED_ORIGINS || '').split(',').map((s) => s.trim())
  return {
    'Access-Control-Allow-Origin': allowed.includes(origin) ? origin : allowed[0] || '',
    'Access-Control-Allow-Methods': 'GET, POST, OPTIONS',
    'Access-Control-Allow-Headers': 'Content-Type',
    'Access-Control-Max-Age': '86400',
    Vary: 'Origin',
  }
}

const json = (data, status, headers) =>
  new Response(JSON.stringify(data), { status, headers: { ...headers, 'Content-Type': 'application/json' } })

async function list(env) {
  const { results } = await env.DB.prepare('SELECT id, name, text, at FROM messages ORDER BY at DESC LIMIT ?').bind(LIST).all()
  return results
}

async function post(req, env, h) {
  const origin = req.headers.get('Origin') || ''
  if (!(env.ALLOWED_ORIGINS || '').split(',').map((s) => s.trim()).includes(origin)) return json({ error: 'not allowed' }, 403, h)

  let body
  try {
    body = await req.json()
  } catch {
    return json({ error: 'bad request' }, 400, h)
  }
  // the trap field: pretend it worked so the bot moves on
  if (body.website) return json({ ok: true, messages: await list(env) }, 200, h)

  const name = clean(body.name, MAX_NAME) || 'anon'
  const text = clean(body.text, MAX_TEXT)
  if (!text) return json({ error: 'write something first' }, 400, h)
  if (LINK.test(name) || LINK.test(text)) return json({ error: 'no links pls' }, 400, h)
  const all_ = name + ' ' + text
  const squashed = squash(all_)
  // also join spaced-out letters (k y s → kys) so they count as one word
  const joined = all_.replace(/\b(?:\S[\s._-]+){2,}\S\b/g, (m) => m.replace(/[\s._-]+/g, ''))
  const words = [...all_.split(/\s+/), ...joined.split(/\s+/)].map(squash)
  if (BLOCKED_ANYWHERE.some((w) => squashed.includes(w)) || words.some((w) => BLOCKED_WORDS.includes(w)))
    return json({ error: "can't post that" }, 400, h)

  const now = Date.now()
  const ip = req.headers.get('CF-Connecting-IP') || 'unknown'
  const who = await hash(ip + '|guestbook')

  const mine = await env.DB.prepare('SELECT MAX(at) AS last, COUNT(*) AS n FROM messages WHERE who = ? AND at > ?')
    .bind(who, now - 86_400_000)
    .first()
  if (mine?.last && now - mine.last < 60_000) return json({ error: 'slow down, wait a minute' }, 429, h)
  if (mine?.n >= 5) return json({ error: "that's enough for today :)" }, 429, h)

  const all = await env.DB.prepare('SELECT COUNT(*) AS n FROM messages WHERE at > ?').bind(now - 600_000).first()
  if (all?.n >= 40) return json({ error: 'too busy rn, try later' }, 429, h)

  await env.DB.prepare('INSERT INTO messages (name, text, at, who) VALUES (?, ?, ?, ?)').bind(name, text, now, who).run()
  return json({ ok: true, messages: await list(env) }, 201, h)
}

export default {
  async fetch(req, env) {
    const h = cors(req, env)
    const { pathname } = new URL(req.url)
    if (req.method === 'OPTIONS') return new Response(null, { status: 204, headers: h })
    if (pathname !== '/messages') return json({ error: 'not found' }, 404, h)
    try {
      if (req.method === 'GET') return json(await list(env), 200, { ...h, 'Cache-Control': 'public, max-age=10' })
      if (req.method === 'POST') return await post(req, env, h)
      return json({ error: 'method not allowed' }, 405, h)
    } catch (e) {
      console.error(e)
      return json({ error: 'something broke, try again' }, 500, h)
    }
  },
}

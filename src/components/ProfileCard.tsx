import { useEffect, useRef, useState } from 'react'
import { config, type Status } from '../config'
import { asset } from '../asset'
import { Icon } from './Icons'
import { Emoji, EmojiText } from './Emoji'
import { Typewriter } from './Typewriter'
import { CardDrops } from './CardDrops'
import { TipSheet } from './TipJar'
import { Lyrics } from './Lyrics'
import { timeEmoji, useLocalTime } from '../clock'

const calm = matchMedia('(prefers-reduced-motion: reduce)').matches
import {
  activityImage,
  avatarUrl,
  decorationUrl,
  emojiUrl,
  flagBadges,
  liveListen,
  lastSeen,
  ago,
  serverTagBadgeUrl,
  useLanyard,
  type LanyardActivity,
  type LanyardPresence,
  type LiveListen,
} from '../lanyard'

const statusText: Record<Status, string> = { online: 'online', idle: 'idle', dnd: 'do not disturb', offline: 'offline' }
const verb: Record<number, string> = { 0: 'playing', 1: 'streaming', 2: 'listening to', 3: 'watching', 5: 'competing in' }

/** Re-render every second while something has a running clock. */
function useNow(active: boolean) {
  const [now, setNow] = useState(Date.now())
  useEffect(() => {
    if (!active) return
    const t = setInterval(() => setNow(Date.now()), 1000)
    return () => clearInterval(t)
  }, [active])
  return now
}

const clock = (ms: number) => {
  const s = Math.max(0, Math.floor(ms / 1000))
  const h = Math.floor(s / 3600)
  const m = Math.floor((s % 3600) / 60)
  const ss = String(s % 60).padStart(2, '0')
  return h ? `${h}:${String(m).padStart(2, '0')}:${ss}` : `${m}:${ss}`
}

/** Hide an <img> that fails to load instead of showing a broken icon. */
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

const hideOnError = (e: React.SyntheticEvent<HTMLImageElement>) => (e.currentTarget.style.display = 'none')

export function ProfileCard({ entered }: { entered: boolean }) {
  const ref = useRef<HTMLElement>(null)
  const { profile, socials, discord } = config
  const live = useLanyard(discord.id)

  // ── merge live Discord data over the config fallbacks ──
  const user = live?.discord_user
  const displayName = user?.global_name || user?.display_name || user?.username || profile.displayName
  const username = user?.username || profile.username
  const status: Status = live?.discord_status ?? profile.status
  const avatar = user && discord.useDiscordAvatar ? avatarUrl(user) : profile.avatar ? asset(profile.avatar) : ''
  const decoration = user?.avatar_decoration_data?.asset
  const tag = user?.primary_guild?.identity_enabled && user.primary_guild.tag ? user.primary_guild : null
  const badges = flagBadges.filter((b) => (user?.public_flags ?? 0) & b.bit)
  // Bio: set live from the Tampermonkey menu (stored in Lanyard KV as "bio"); empty there hides it.
  const bio = live?.kv && 'bio' in live.kv ? live.kv.bio : profile.bio
  const custom = discord.showCustomStatus ? live?.activities.find((a) => a.type === 4) : undefined
  const game = !discord.showActivity ? undefined : live?.activities.find((a) => a.type !== 4 && a.id !== 'spotify:1' && a.name !== 'Spotify')
  const spotify = discord.showActivity && live?.listening_to_spotify ? live.spotify : null
  const hasListen = !!live?.kv?.soundcloud
  const seen = status === 'offline' ? lastSeen(live) : null
  const now = useNow(!!(spotify || game?.timestamps?.start || hasListen || seen))
  const clockNow = useLocalTime()
  const [copied, setCopied] = useState(false)
  const [tipOpen, setTipOpen] = useState(false)
  const copyDiscord = (e: React.MouseEvent) => {
    e.preventDefault()
    copyText(username).then(() => {
      setCopied(true)
      setTimeout(() => setCopied(false), 1500)
    })
  }
  const listen = liveListen(live, now)

  // 3D tilt + glare that follows the pointer.
  const onMove = (e: React.PointerEvent) => {
    const el = ref.current
    if (!el || e.pointerType !== 'mouse') return
    const r = el.getBoundingClientRect()
    const x = (e.clientX - r.left) / r.width
    const y = (e.clientY - r.top) / r.height
    el.style.transform = `rotateX(${(0.5 - y) * 10}deg) rotateY(${(x - 0.5) * 12}deg)`
    el.style.setProperty('--gx', `${x * 100}%`)
    el.style.setProperty('--gy', `${y * 100}%`)
  }
  const onLeave = () => {
    if (ref.current) ref.current.style.transform = ''
  }

  return (
    <article className="card" ref={ref} onPointerMove={onMove} onPointerLeave={onLeave} aria-label="Profile">
      {config.effects.rain && !calm && <CardDrops />}
      <div className="banner">{profile.banner && <img src={asset(profile.banner)} alt="" />}</div>
      <div className="card-body">
        <div className="avatar-area">
          {avatar ? (
            <img className="avatar" src={avatar} alt={`${username} avatar`} />
          ) : (
            <div className="avatar avatar-gen" aria-hidden="true">
              {displayName.slice(0, 1)}
            </div>
          )}
          {decoration && <img className="decoration" src={decorationUrl(decoration)} alt="" onError={hideOnError} />}
          <span className="status" title={statusText[status]}>
            <i className={`status-dot ${status}`} />
          </span>
          {custom && (custom.state || custom.emoji) && (
            // Discord custom status, as a thought bubble drifting off the avatar. Re-pops when it changes.
            <p className="thought" key={`${custom.emoji?.name ?? ''}${custom.state ?? ''}`} title={custom.state}>
              {custom.emoji &&
                (emojiUrl(custom.emoji) ? <img src={emojiUrl(custom.emoji)} alt={custom.emoji.name} /> : <Emoji e={custom.emoji.name} className="thought-emoji" />)}
              {custom.state && <span className="thought-text"><Typewriter text={custom.state} active={entered} delay={1300} speed={38} render={(t) => <EmojiText text={t} />} /></span>}
            </p>
          )}
        </div>

        <div className="name-row">
          <h2 className="display-name" title={displayName}>
            <Typewriter text={displayName} active={entered} delay={650} speed={110} render={(t) => <EmojiText text={t} />} />
          </h2>
          {badges.length > 0 && (
            <ul className="flag-badges" aria-label="Badges">
              {badges.map((b) => (
                <li key={b.bit}>
                  <img src={b.icon} alt={b.name} title={b.name} onError={hideOnError} />
                </li>
              ))}
            </ul>
          )}
        </div>

        <p className="username">
          {tag && (
            <span className="server-tag" title="Server tag">
              {tag.identity_guild_id && tag.badge && (
                <img src={serverTagBadgeUrl(tag.identity_guild_id, tag.badge)} alt="" onError={hideOnError} />
              )}
              <EmojiText text={tag.tag ?? ''} />
            </span>
          )}
          <span className={`status-text ${status}`}>
            {statusText[status]}
            {seen && <span className="last-seen"> · last seen {ago(now - seen)}</span>}
          </span>
        </p>
        <p className="local-time" title={config.time.timezone.replace(/_/g, ' ')}>
          <Emoji e={timeEmoji(clockNow.hour)} />
          <span>{clockNow.label}</span>
          <span className="local-time-for">for me</span>
        </p>

        {bio && <p className="bio"><EmojiText text={bio} /></p>}

        {socials.length > 0 && (
          <nav className="socials" aria-label="Links">
            {socials.map((s) => (
              s.icon === 'discord' ? (
                // Discord profile links only work for friends, so this copies your username instead.
                <a key={s.href} className="social" href={s.href} onClick={copyDiscord} aria-label={`Copy Discord username @${username}`} title={`copy @${username}`}>
                  <Icon name={s.icon} />
                  {copied && <span className="copied">copied @{username}</span>}
                </a>
              ) : (
                <a key={s.href} className="social" href={s.href} target="_blank" rel="noopener" aria-label={s.label} title={s.label}>
                  <Icon name={s.icon} />
                </a>
              )
            ))}
            {config.tips.length > 0 && (
              <button type="button" className={`social${tipOpen ? ' is-on' : ''}`} onClick={() => setTipOpen((o) => !o)} aria-label="Tip jar" aria-expanded={tipOpen} title="tip jar">
                <Icon name="wallet" />
              </button>
            )}
          </nav>
        )}

        {listen ? (
          <LiveListenRow s={listen} />
        ) : spotify ? (
          <SpotifyRow s={spotify} now={now} />
        ) : game ? (
          <GameRow a={game} now={now} />
        ) : (
          config.activity && <ConfigRow />
        )}
      </div>
      {config.tips.length > 0 && <TipSheet open={tipOpen} onClose={() => setTipOpen(false)} />}
    </article>
  )
}

function SpotifyRow({ s, now }: { s: NonNullable<LanyardPresence['spotify']>; now: number }) {
  const { start, end } = s.timestamps
  const pct = Math.min(100, ((now - start) / (end - start)) * 100)
  return (
    <a className="activity" href={s.track_id ? `https://open.spotify.com/track/${s.track_id}` : undefined} target="_blank" rel="noopener">
      {s.album_art_url && <img className="activity-img" src={s.album_art_url} alt="" />}
      <span className="activity-text">
        <small>listening on spotify</small>
        <strong>{s.song}</strong>
        <span>{s.artist}</span>
        <span className="activity-bar">
          <b>
            <i style={{ width: `${pct}%` }} />
          </b>
          <em>{clock(now - start)}</em>
        </span>
      </span>
    </a>
  )
}

function GameRow({ a, now }: { a: LanyardActivity; now: number }) {
  const img = activityImage(a)
  return (
    <div className="activity">
      {img ? (
        <img className="activity-img" src={img} alt="" onError={hideOnError} />
      ) : (
        <span className="activity-art" aria-hidden="true">
          <span />
        </span>
      )}
      <span className="activity-text">
        <small>{verb[a.type] ?? 'playing'}</small>
        <strong>{a.name}</strong>
        {a.details && <span>{a.details}</span>}
        {a.state && <span>{a.state}</span>}
        {a.timestamps?.start && <span className="activity-time">{clock(now - a.timestamps.start)} elapsed</span>}
      </span>
    </div>
  )
}

function ConfigRow() {
  const activity = config.activity!
  return (
    <a className="activity" href={activity.href} target="_blank" rel="noopener">
      <span className="activity-art" aria-hidden="true">
        <span />
      </span>
      <span className="activity-text">
        <small>{activity.label}</small>
        <strong>{activity.title}</strong>
        <span>{activity.detail}</span>
        {activity.progress != null && (
          <span className="activity-bar" aria-label={`${activity.progress}% done`}>
            <b>
              <i style={{ width: `${activity.progress}%` }} />
            </b>
            <em>{activity.progress}%</em>
          </span>
        )}
      </span>
    </a>
  )
}


/** What you're playing on soundcloud.com right now (pushed by the userscript). */
function LiveListenRow({ s }: { s: LiveListen & { pos: number } }) {
  const pct = s.duration ? Math.min(100, (s.pos / s.duration) * 100) : 0
  return (
    <>
    <a className="activity" href={s.url || undefined} target="_blank" rel="noopener">
      {s.artwork ? (
        <img className="activity-img" src={s.artwork} alt="" />
      ) : (
        <span className="activity-art" aria-hidden="true">
          <span />
        </span>
      )}
      <span className="activity-text">
        <small>
          {s.playing ? <span className="live-dot" aria-hidden="true" /> : null}
          {s.playing ? 'listening on soundcloud' : 'paused on soundcloud'}
        </small>
        <strong><EmojiText text={s.title} /></strong>
        {s.artist && <span><EmojiText text={s.artist} /></span>}
        <span className="activity-bar">
          <b>
            <i style={{ width: `${pct}%` }} />
          </b>
          <em>
            {clock(s.pos * 1000)}
            {s.duration ? ` / ${clock(s.duration * 1000)}` : ''}
          </em>
        </span>
      </span>
    </a>
    <Lyrics song={s} />
    </>
  )
}

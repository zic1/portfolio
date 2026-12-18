import { useRef } from 'react'
import { config } from '../config'
import { asset } from '../asset'
import { Icon } from './Icons'

const statusText = { online: 'online', idle: 'idle', dnd: 'do not disturb', offline: 'offline' }

export function ProfileCard() {
  const ref = useRef<HTMLElement>(null)
  const { profile, socials, activity } = config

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
      <div className="banner">{profile.banner && <img src={asset(profile.banner)} alt="" />}</div>
      <div className="card-body">
        <div className="avatar-area">
          {profile.avatar ? (
            <img className="avatar" src={asset(profile.avatar)} alt={`${profile.username} avatar`} />
          ) : (
            <div className="avatar avatar-gen" aria-hidden="true">
              {profile.displayName.slice(0, 1)}
            </div>
          )}
          <span className="status" title={statusText[profile.status]}>
            <i className={`status-dot ${profile.status}`} />
          </span>
        </div>

        <div className="name-row">
          <h2 className="display-name" title={profile.displayName}>
            {profile.displayName}
          </h2>
          {profile.badges.length > 0 && (
            <ul className="badges">
              {profile.badges.map((b) => (
                <li key={b}>{b}</li>
              ))}
            </ul>
          )}
        </div>
        <p className="username">@{profile.username}</p>
        {profile.bio && <p className="bio">{profile.bio}</p>}

        {socials.length > 0 && (
          <nav className="socials" aria-label="Links">
            {socials.map((s) => (
              <a key={s.href} className="social" href={s.href} target="_blank" rel="noopener" aria-label={s.label} title={s.label}>
                <Icon name={s.icon} />
              </a>
            ))}
          </nav>
        )}

        {activity && (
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
        )}
      </div>
    </article>
  )
}

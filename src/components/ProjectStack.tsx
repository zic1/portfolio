import { useEffect, useRef, useState } from 'react'
import { config, type Project } from '../config'
import { useRepos, type RepoInfo } from '../github'
import { ago } from '../lanyard'
import { Emoji } from './Emoji'
import { Icon } from './Icons'

const MAX = 5

/**
 * Projects as little cards fanned out behind the profile card (a row above it on narrow screens).
 * Hover pulls one out, click flips it forward to show the details and link.
 */
export function ProjectStack() {
  const projects = config.projects.slice(0, MAX)
  const repos = useRepos(projects.map((p) => p.repo).filter((r): r is string => !!r))
  const [picked, setPicked] = useState<number | null>(null)
  const ref = useRef<HTMLUListElement>(null)
  const now = Date.now()

  // put the card back on Esc or a click anywhere else
  useEffect(() => {
    if (picked == null) return
    const onKey = (e: KeyboardEvent) => e.key === 'Escape' && setPicked(null)
    const onDown = (e: PointerEvent) => !ref.current?.contains(e.target as Node) && setPicked(null)
    addEventListener('keydown', onKey)
    addEventListener('pointerdown', onDown)
    return () => {
      removeEventListener('keydown', onKey)
      removeEventListener('pointerdown', onDown)
    }
  }, [picked])

  // fan angles: the first project is on top and closest to the card
  const step = projects.length > 1 ? Math.min(12, 36 / (projects.length - 1)) : 0

  return (
    <ul className={`pj-stack${picked != null ? ' has-picked' : ''}`} ref={ref} aria-label="Projects">
      {projects.map((p, i) => (
        <ProjectCard
          key={p.title}
          p={p}
          i={i}
          n={projects.length}
          angle={-3 - i * step}
          info={p.repo ? repos[p.repo] : undefined}
          now={now}
          picked={picked === i}
          onPick={() => setPicked((o) => (o === i ? null : i))}
        />
      ))}
    </ul>
  )
}

function ProjectCard({
  p,
  i,
  n,
  angle,
  info,
  now,
  picked,
  onPick,
}: {
  p: Project
  i: number
  n: number
  angle: number
  info?: RepoInfo
  now: number
  picked: boolean
  onPick: () => void
}) {
  const href = p.href || (p.repo ? `https://github.com/${p.repo}` : undefined)
  const art = p.emoji ? <Emoji e={p.emoji} /> : <Icon name="folder" />
  return (
    <li
      className={`pj-card${picked ? ' is-picked' : ''}`}
      style={{ '--i': i, '--z': n - i, '--rot': `${angle}deg` } as React.CSSProperties}
    >
      <div className="pj-inner">
        <button type="button" className="pj-face pj-front" onClick={onPick} aria-expanded={picked} inert={picked}>
          <span className="pj-art" aria-hidden="true">{art}</span>
          <strong>{p.title}</strong>
          {p.tags?.[0] && <span className="pj-tag">{p.tags[0]}</span>}
        </button>
        <div className="pj-face pj-back" inert={!picked} onClick={(e) => e.target === e.currentTarget && onPick()}>
          <div className="pj-top">
            <span className="pj-art is-small" aria-hidden="true">{art}</span>
            <strong>{p.title}</strong>
            {info && (
              <span className="pj-stars" title={`${info.stars} stars`}>
                <Icon name="star" />
                {info.stars}
              </span>
            )}
          </div>
          <p className="pj-desc">{p.description}</p>
          {p.tags && p.tags.length > 0 && (
            <div className="pj-tags">
              {p.tags.map((t) => <span key={t} className="pj-tag">{t}</span>)}
            </div>
          )}
          <div className="pj-foot">
            {info && <span className="pj-pushed">updated {ago(now - info.pushed)}</span>}
            {p.note && <span className="pj-note">{p.note}</span>}
            {href && (
              <a className="pj-open" href={href} target="_blank" rel="noopener">
                open ↗
              </a>
            )}
          </div>
        </div>
      </div>
    </li>
  )
}

import { useState } from 'react'
import { config } from '../config'

export function Gate({ onEnter }: { onEnter: () => void }) {
  const [leaving, setLeaving] = useState(false)
  const go = () => {
    if (leaving) return
    setLeaving(true)
    setTimeout(onEnter, 550)
  }
  return (
    <div
      className={`gate${leaving ? ' is-leaving' : ''}`}
      role="button"
      tabIndex={0}
      autoFocus
      onClick={go}
      onKeyDown={(e) => (e.key === 'Enter' || e.key === ' ') && go()}
    >
      <p className="gate-text">{config.enterText}</p>
    </div>
  )
}

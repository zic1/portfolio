import { useEffect, useState } from 'react'

export interface RepoInfo {
  stars: number
  pushed: number
}

const CACHE_KEY = 'gh-repos'
const CACHE_MS = 30 * 60_000

/** Stars + last push for GitHub repos ('owner/name'). Cached 30 min so visitors don't hit GitHub's rate limit. */
export function useRepos(names: string[]) {
  const [repos, setRepos] = useState<Record<string, RepoInfo>>(() => {
    try {
      const c = JSON.parse(sessionStorage.getItem(CACHE_KEY) || 'null')
      return c && Date.now() - c.at < CACHE_MS ? c.repos : {}
    } catch {
      return {}
    }
  })
  const key = names.join(',')

  useEffect(() => {
    const missing = [...new Set(names)].filter((r) => !repos[r])
    if (!missing.length) return
    let alive = true
    Promise.all(
      missing.map((r) =>
        fetch(`https://api.github.com/repos/${r}`)
          .then((res) => (res.ok ? res.json() : null))
          .then((d) => (d ? ([r, { stars: d.stargazers_count, pushed: Date.parse(d.pushed_at) }] as const) : null))
          .catch(() => null),
      ),
    ).then((got) => {
      if (!alive) return
      setRepos((prev) => {
        const next = { ...prev }
        for (const g of got) if (g) next[g[0]] = g[1]
        sessionStorage.setItem(CACHE_KEY, JSON.stringify({ at: Date.now(), repos: next }))
        return next
      })
    })
    return () => {
      alive = false
    }
  }, [key])

  return repos
}

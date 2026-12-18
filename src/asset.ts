/** Resolve a path in /public against the site's base, so it works on GitHub Pages too. */
export const asset = (p: string) => (/^(https?:|data:|blob:)/.test(p) ? p : import.meta.env.BASE_URL + p.replace(/^\.?\//, ''))

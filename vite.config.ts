import { defineConfig, type Plugin } from 'vite'
import react from '@vitejs/plugin-react'
import fs from 'node:fs'
import path from 'node:path'
import { fileURLToPath } from 'node:url'

/**
 * Lets the lyrics maker (http://localhost:5173/tools/lyrics-maker.html) save .lrc files
 * straight into public/lyrics/. Dev server only: none of this is in the built site.
 */
function lyricsSaver(): Plugin {
  const dir = fileURLToPath(new URL('./public/lyrics', import.meta.url))
  return {
    name: 'lyrics-saver',
    apply: 'serve',
    configureServer(server) {
      server.middlewares.use('/__save-lyrics', (req, res) => {
        const origin = req.headers.origin || ''
        const host = req.headers.host || ''
        // only the dev server's own pages may save
        if (req.method !== 'POST' || !/^https?:\/\/(localhost|127\.0\.0\.1)(:\d+)?$/.test(origin) || new URL(origin).host !== host) {
          res.statusCode = 403
          return res.end('not allowed')
        }
        let body = ''
        req.on('data', (c) => {
          body += c
          if (body.length > 200_000) req.destroy()
        })
        req.on('end', () => {
          try {
            const { name, lrc } = JSON.parse(body) as { name: string; lrc: string }
            if (typeof lrc !== 'string' || !/^[\w.-]+\.lrc$/.test(name) || name.startsWith('.')) throw new Error('bad name')
            fs.mkdirSync(dir, { recursive: true })
            fs.writeFileSync(path.join(dir, name), lrc, 'utf8')
            res.setHeader('Content-Type', 'application/json')
            res.end(JSON.stringify({ ok: true, path: `public/lyrics/${name}` }))
          } catch (e) {
            res.statusCode = 400
            res.end(String(e))
          }
        })
      })
    },
  }
}

// GitHub Pages serves a project site at https://<user>.github.io/<repo>/.
// Relative base ('./') works for both a project site and a custom domain,
// because the site is a single page and never relies on the path.
export default defineConfig({
  base: './',
  plugins: [react(), lyricsSaver()],
  build: {
    target: 'es2020',
  },
})

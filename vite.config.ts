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

/**
 * `npm run build:wallpaper`: a copy of the site for Wallpaper Engine, which opens it from disk (file://).
 * Pages opened from a file can't load module scripts or fetch() local files, so the code and CSS are
 * put inside index.html as a plain <script>/<style>, and public/lyrics/*.lrc go in as window.__LYRICS__.
 */
function wallpaperHtml(): Plugin {
  const lyricsDir = fileURLToPath(new URL('./public/lyrics', import.meta.url))
  return {
    name: 'wallpaper-html',
    apply: 'build',
    enforce: 'post',
    generateBundle(_, bundle) {
      const html = Object.values(bundle).find((f) => f.type === 'asset' && f.fileName === 'index.html')
      if (!html || html.type !== 'asset') return
      let page = String(html.source)
      let js = ''
      let css = ''
      for (const [name, f] of Object.entries(bundle)) {
        if (f.type === 'chunk') js += f.code
        else if (name.endsWith('.css')) css += String(f.source)
        else continue
        delete bundle[name]
      }
      const lyrics: Record<string, string> = {}
      if (fs.existsSync(lyricsDir)) {
        for (const n of fs.readdirSync(lyricsDir)) if (n.endsWith('.lrc')) lyrics[n] = fs.readFileSync(path.join(lyricsDir, n), 'utf8')
      }
      const safe = (s: string) => s.replace(/<\/(script|style)/gi, '<\\/$1')
      page = page
        .replace(/<script type="module"[^>]*><\/script>\s*/g, '')
        .replace(/<link rel="stylesheet"[^>]*href="\.\/assets\/[^"]+\.css"[^>]*>\s*/g, '')
        .replace(/<link rel="modulepreload"[^>]*>\s*/g, '')
        .replace('</head>', () => `<style>${safe(css)}</style>\n</head>`)
        .replace('</body>', () => `<script>window.__LYRICS__=${JSON.stringify(lyrics).replace(/</g, '\\u003c')}</script>\n<script>${safe(js)}</script>\n</body>`)
      html.source = page
    },
  }
}

// GitHub Pages serves a project site at https://<user>.github.io/<repo>/.
// Relative base ('./') works for both a project site and a custom domain,
// because the site is a single page and never relies on the path.
export default defineConfig(({ mode }) =>
  mode === 'wallpaper'
    ? {
        base: './',
        plugins: [react(), wallpaperHtml()],
        build: {
          target: 'es2020',
          outDir: 'wallpaper',
          emptyOutDir: true,
          modulePreload: false,
          cssCodeSplit: false,
          rollupOptions: { output: { format: 'iife' } },
        },
      }
    : {
        base: './',
        plugins: [react(), lyricsSaver()],
        build: {
          target: 'es2020',
        },
      },
)

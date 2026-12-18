import { defineConfig } from 'vite'
import react from '@vitejs/plugin-react'

// GitHub Pages serves a project site at https://<user>.github.io/<repo>/.
// Relative base ('./') works for both a project site and a custom domain,
// because routing is hash-based (HashRouter) and never relies on the path.
export default defineConfig({
  base: './',
  plugins: [react()],
  build: {
    target: 'es2020',
  },
})

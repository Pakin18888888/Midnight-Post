import { defineConfig } from 'vite'
import demo from './server/demo.js'
import { indexOfLetters, normalize, present } from './server/lookup.js'
const index = indexOfLetters(demo)
function local(server) {
  server.middlewares.use('/api/letter', async (req, res) => {
    res.setHeader('Cache-Control', 'no-store')
    res.setHeader('Content-Type', 'application/json')
    try {
      if (
        req.method !== 'POST' ||
        req.headers['content-type'] !== 'application/json'
      )
        throw Error()
      let body = ''
      for await (const c of req) {
        body += c
        if (body.length > 2048) throw Error()
      }
      const { name, token } = JSON.parse(body)
      res.end(
        JSON.stringify(token ? null : present(index.get(normalize(name)))),
      )
    } catch {
      res.statusCode = 400
      res.end('null')
    }
  })
}
export default defineConfig({
  build: {
    rollupOptions: {
      output: {
        manualChunks(id) {
          if (id.endsWith('three.core.js')) return 'math-geometry'
          if (id.endsWith('three.module.js')) return 'webgl'
          if (id.includes('/gsap/')) return 'animation'
        },
      },
    },
  },
  server: {
    host: '127.0.0.1',
    port: 5180,
    strictPort: true,
    fs: { deny: ['**/server/**', '**/api/**', '**/.env*', '**/.git/**'] },
  },
  plugins: [
    {
      name: 'local-fiction',
      configureServer: local,
      configurePreviewServer: local,
    },
  ],
})

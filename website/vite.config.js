import { defineConfig } from 'vite'
import { local } from './server/local09.mjs'
async function setup(server) {
  const api = await local()
  server.middlewares.use('/api/post', async (req, res) => {
    try {
      if (
        !/^127\.0\.0\.1:\d+$/.test(req.headers.host) ||
        (req.headers.origin &&
          req.headers.origin !== 'http://' + req.headers.host)
      )
        throw Error()
      let body = ''
      req.setEncoding('utf8')
      for await (const chunk of req) {
        body += chunk
        if (body.length > 4200000) throw Error()
      }
      req.body = JSON.parse(body)
      await api(req, res)
    } catch {
      res.statusCode = 400
      res.end('{}')
    }
  })
}
export default defineConfig({
  server: {
    host: '127.0.0.1',
    port: 5209,
    strictPort: true,
    fs: {
      strict: true,
      allow: [process.cwd()],
      deny: ['**/server/**', '**/api/**', '**/.env*', '**/.git/**'],
    },
  },
  plugins: [
    { name: 'post09', configureServer: setup, configurePreviewServer: setup },
  ],
})

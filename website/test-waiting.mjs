import { chromium } from 'playwright'
import { preview } from 'vite'
import assert from 'node:assert/strict'
const live = process.argv.includes('--live')
const server = live
  ? null
  : await preview({
      preview: { host: '127.0.0.1', port: 5243, strictPort: true },
      configFile: false,
    })
const url = live
  ? 'https://midnight-post-ebon.vercel.app/'
  : 'http://127.0.0.1:5243/'
try {
  for (const allow of [true, false]) {
    const browser = await chromium.launch({
      channel: 'chrome',
      args: [
        '--autoplay-policy=' +
          (allow
            ? 'no-user-gesture-required'
            : 'document-user-activation-required'),
      ],
    })
    try {
      const p = await browser.newPage({
        viewport: { width: allow ? 390 : 1280, height: 800 },
      })
      p.setDefaultTimeout(6000)
      const errors = []
      p.on('pageerror', (e) => errors.push(e.name))
      await p.addInitScript(() => {
        window.AudioContext = class extends AudioContext {
          constructor() {
            super()
            if (!window.monitor) {
              const meter = this.createAnalyser()
              const original = AudioNode.prototype.connect
              AudioNode.prototype.connect = function (dest, ...args) {
                if (dest === meter.context.destination && this !== meter)
                  original.call(this, meter)
                return original.call(this, dest, ...args)
              }
              window.monitor = { ctx: this, meter }
            }
          }
        }
      })
      if (!live)
        await p.route('**/api/post', (r) =>
          r.fulfill({
            json: { now: Date.now(), opensAt: Date.now() + 3600000 },
          }),
        )
      await p.goto(url)
      await p.waitForSelector('.digits')
      assert.equal(await p.locator('footer,button').count(), 0)
      assert.match(await p.textContent('h1'), /คิน/)
      console.log('before tap', await p.evaluate(() => monitor.ctx.state))
      if (!allow)
        await p.touchscreen.tap(155, 330).catch(() => p.mouse.click(155, 330))
      await p.waitForFunction(() => {
        const arr = new Float32Array(2048)
        monitor.meter.getFloatTimeDomainData(arr)
        return arr.some((n) => Math.abs(n) > 0.008)
      })
      console.log('Audio signal OK', allow ? 'autoplay' : 'gesture')
      if (live)
        await p.screenshot({
          path: 'shots/season/live-kin-' + p.viewportSize().width + '.png',
        })
      assert.deepEqual(errors, [])
    } finally {
      await browser.close()
    }
  }
} finally {
  await server?.close()
}

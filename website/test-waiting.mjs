import { chromium, webkit } from 'playwright'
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
  for (const engine of process.argv.includes('--webkit')
    ? [webkit]
    : [chromium])
    for (const allow of engine === webkit ? [false] : [true, false]) {
      const browser = await engine.launch(
        engine === webkit
          ? {}
          : {
              channel: 'chrome',
              args: [
                '--autoplay-policy=' +
                  (allow
                    ? 'no-user-gesture-required'
                    : 'document-user-activation-required'),
              ],
            },
      )
      try {
        const p = await browser.newPage({
          hasTouch: true,
          isMobile: true,
          viewport: { width: allow ? 390 : 375, height: 800 },
        })
        p.setDefaultTimeout(6000)
        const errors = []
        p.on('pageerror', (e) => errors.push(e.name))
        if (!allow && !live)
          await p.addInitScript(() => {
            const play = HTMLMediaElement.prototype.play
            let touched = false
            window.addEventListener(
              'touchend',
              () => {
                touched = true
              },
              { capture: true },
            )
            HTMLMediaElement.prototype.play = function () {
              if (!touched)
                return Promise.reject(
                  new DOMException('blocked', 'NotAllowedError'),
                )
              return play.call(this)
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
        const state = () =>
          p.evaluate(() => {
            const a = document.querySelector('audio')
            return [a.paused, a.currentTime, a.error?.code]
          })
        console.log(engine.name(), 'before tap', await state())
        if (!allow && !live) assert.equal((await state())[0], true)
        if (!allow) await p.touchscreen.tap(155, 330)
        await p.waitForFunction(() => {
          const a = document.querySelector('audio')
          return (
            !a.paused &&
            !a.muted &&
            a.volume > 0 &&
            a.currentTime > 0.55 &&
            a.loop &&
            !a.controls
          )
        })
        const first = await state()
        await p.touchscreen.tap(150, 320)
        await p.waitForFunction(
          (t) => document.querySelector('audio').currentTime > t + 0.25,
          first[1],
        )
        assert.equal(await p.locator('audio').count(), 1)
        console.log('playing', await state())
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

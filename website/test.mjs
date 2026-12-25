import { createServer } from 'vite'
import { chromium } from 'playwright'
import assert from 'node:assert/strict'
import demo from './server/demo.js'
import { normalize, indexOfLetters } from './server/lookup.js'
assert.throws(() =>
  indexOfLetters([...demo, { ...demo[1], aliases: ['  nUt ', 'x', 'y'] }]),
)
assert.equal(normalize('  a   B '), 'a b')
process.env.MIDNIGHT_TEST = '1'
const server = await createServer({ server: { port: 5219, hmr: false } })
await server.listen()
const browser = await chromium.launch({
  channel: 'chrome',
  args: ['--enable-unsafe-swiftshader'],
})
const url = 'http://127.0.0.1:5219/'
const errors = []
try {
  for (const run of [0, 1, 2]) {
    const fallback = run === 1
    const page = await browser.newPage({
      viewport: { width: 390, height: 844 },
      reducedMotion: run ? 'reduce' : 'no-preference',
    })
    page.setDefaultTimeout(18000)
    page.on('pageerror', (e) => errors.push(e.message))
    page.on('console', (m) => {
      if (['warning', 'error'].includes(m.type())) errors.push(m.text())
    })
    if (fallback)
      await page.addInitScript(() => {
        const orig = HTMLCanvasElement.prototype.getContext
        HTMLCanvasElement.prototype.getContext = function (t, ...args) {
          return t === 'webgl2' ? null : orig.call(this, t, ...args)
        }
      })
    await page.goto(url+'l/demo-0')
    await page.waitForSelector('#loading', { state: 'detached' })
    await page.waitForSelector('canvas')
    const click = async (s) => {
      if (s === 'next') await page.waitForTimeout(320)
      await page.click('#' + s)
    }
    const shot = async (n) => {
      if (!run) {
        await page.waitForTimeout(1550)
        await page.screenshot({ path: 'shots/phase09/' + n + '.jpg' })
      }
    }
    if (!run) {
      for (const row of demo)
        for (const name of row.aliases) {
          const result = await page.request.post(url + 'api/post', {
            data: { name, op: 'open', token:'demo-'+demo.indexOf(row) },
          })
          assert.equal(result.status(), 200, name)
          assert.equal(
            (await result.json()).letter?.displayName,
            row.displayName,
          )
        }
      for (const name of ['', 'นั', 'Nutty', 'ผิด'])
        assert.equal(
          (
            await (
              await page.request.post(url + 'api/post', {
                data: { name, op: 'open', token:'demo-0' },
              })
            ).json()
          ).letter,
          undefined,
        )
      await page.fill('input', 'ผิด')
      await page.press('input', 'Enter')
      await page.waitForSelector('[role=alert]:not(:empty)')
    }
    for (const [i, row] of demo.entries()) {
      if (run) await page.unroute('**/api/post')
      const width = run === 2 ? 1280 : fallback ? 360 : [390, 768, 1120][i]
      await page.setViewportSize({ width, height: width === 1120 ? 720 : 800 })
      if (run)
        await page.route('**/api/post', async (route) => {
          const response = await route.fetch()
          const data = await response.json()
          if(data.letter) data.letter.storyMode =
            row.storyMode === 'letter' ? 'cinematic' : 'letter'
          await route.fulfill({ json: data })
        })
      await page.goto(url+'l/demo-'+i)
      await page.fill('input', i ? row.aliases[0] : '  nUt  ')
      await page.press('input', 'Enter')
      await page.waitForSelector('#open')
      assert.equal(await page.textContent('h2'), 'ถึง' + row.displayName)
      await page.evaluate(() => {
        const b = document.querySelector('#open')
        b.click()
        b.click()
      })
      await page.waitForSelector('.read')
      await shot(row.theme)
      if (row.theme === 'arcade' && (await page.locator('#next').count()))
        await click('next')
      await shot(row.theme + 'On')
      if (row.theme === 'arcade' && (await page.locator('.story p').count())) {
        assert.equal(await page.textContent('.story p'), row.letter[1])
        await click('back')
      }
      if (await page.locator('#next').count()) {
        await click('next')
        await click('back')
        assert.equal(await page.locator('#all').count(), 0)
        for (let n = 0; n < 3; n++) {
          await click('next')
          assert.equal(await page.textContent('.story p'), row.letter[n + 1])
        }
      } else assert((await page.textContent('article')).includes(row.letter[3]))
      await click((await page.locator('#end').count()) ? 'end' : 'next')
      await page.waitForSelector('#again')
      assert((await page.textContent('main')).includes(row.endingMessage))
      assert.equal(await page.textContent('header span'), '00:00')
      await shot(row.theme + 'End')
      await click(i ? 'again' : 'close')
      await page.waitForSelector('input')
      assert.equal(await page.inputValue('input'), '')
      console.log(
        row.theme,
        width,
        fallback,
        await page.evaluate(() => performance.memory?.usedJSHeapSize),
      )
    }
    await page.goto(url+'l/demo-0')
    await page.fill('input', 'Nut')
    await page.press('input', 'Enter')
    await page.waitForSelector('#open')
    await page.reload()
    await page.waitForSelector('input')
    assert.equal(await page.inputValue('input'), '')
    await page.goto(url+'l/demo-1')
    await page.fill('input', 'Fon')
    await page.press('input', 'Enter')
    await page.waitForSelector('#open')
    await page.goto('about:blank')
    await page.goBack()
    await page.waitForSelector('input')
    assert.equal(await page.inputValue('input'), '')
    assert.equal(await page.locator('#open').count(), 0)
    await page.close()
  }
  assert.deepEqual(errors, [])
  console.log('OK')
} finally {
  console.log(errors)
  await browser.close()
  await server.close()
  await globalThis.__midnightPG?.close()
}

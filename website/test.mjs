import { chromium } from 'playwright'
import assert from 'node:assert/strict'
import demo from './server/demo.js'
import { normalize, indexOfLetters } from './server/lookup.js'
assert.throws(() =>
  indexOfLetters([...demo, { ...demo[1], aliases: ['  nUt ', 'x', 'y'] }]),
)
assert.equal(normalize('  a   B '), 'a b')
const browser = await chromium.launch({
  channel: 'chrome',
  args: ['--enable-unsafe-swiftshader'],
})
const url = 'http://127.0.0.1:5180/'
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
    await page.goto(url)
    await page.waitForSelector('#loading', { state: 'detached' })
    assert.equal(await page.locator('#stage .model').count(), fallback ? 0 : 1)
    const click = async (s) => {
      if (s === 'next') await page.waitForTimeout(320)
      await page.click('#' + s)
    }
    const shot = async (n) => {
      if (!run) {
        await page.waitForTimeout(1550)
        await page.screenshot({ path: 'shots/motion/' + n + '.jpg' })
      }
    }
    if (!fallback) {
      for (const row of demo)
        for (const name of row.aliases) {
          const result = await page.request.post(url + 'api/letter', {
            data: { name },
          })
          assert.equal((await result.json()).displayName, row.displayName)
        }
      for (const name of ['', 'นั', 'Nutty', 'ผิด'])
        assert.equal(
          await (
            await page.request.post(url + 'api/letter', { data: { name } })
          ).json(),
          null,
        )
      await page.fill('input', 'ผิด')
      await page.press('input', 'Enter')
      await page.waitForSelector('#error:not(:empty)')
    }
    for (const [i, row] of demo.entries()) {
      const width = run === 2 ? 1280 : fallback ? 360 : [390, 768, 1120][i]
      await page.setViewportSize({ width, height: width === 1120 ? 720 : 800 })
      if (run)
        await page.route('**/api/letter', async (route) => {
          const response = await route.fetch()
          const data = await response.json()
          data.storyMode = row.storyMode === 'letter' ? 'cinematic' : 'letter'
          await route.fulfill({ json: data })
        })
      await page.fill('input', i ? row.aliases[0] : '  nUt  ')
      await page.press('input', 'Enter')
      await page.waitForSelector('#open')
      assert.equal(await page.textContent('h1'), 'ถึง' + row.displayName)
      await page.evaluate(() => {
        const b = document.querySelector('#open')
        b.click()
        b.click()
      })
      await page.waitForSelector('#action')
      await shot(row.theme)
      await click('action')
      await shot(row.theme + 'On')
      if (row.theme === 'arcade' && (await page.locator('#story').count())) {
        assert.equal(
          await page.getAttribute('#story', 'aria-label'),
          row.letter[1],
        )
        await click('back')
      }
      if (await page.locator('#next').count()) {
        await click('next')
        await click('back')
        await click('all')
        assert((await page.textContent('article')).includes(row.letter[3]))
        await click('back')
        for (let n = 0; n < 3; n++) {
          await click('next')
          assert.equal(
            await page.getAttribute('#story', 'aria-label'),
            row.letter[n + 1],
          )
        }
      } else assert((await page.textContent('article')).includes(row.letter[3]))
      await click('end')
      await page.waitForSelector('#again')
      assert((await page.textContent('main')).includes(row.endingMessage))
      assert.equal(await page.textContent('strong'), '00:00')
      await shot(row.theme + 'End')
      await click(i ? 'again' : 'close')
      assert.equal(await page.inputValue('input'), '')
      console.log(
        row.theme,
        width,
        fallback,
        await page.evaluate(() => performance.memory?.usedJSHeapSize),
      )
    }
    await page.fill('input', 'Nut')
    await page.press('input', 'Enter')
    await page.waitForSelector('#open')
    await page.reload()
    await page.waitForSelector('input')
    assert.equal(await page.inputValue('input'), '')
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
}

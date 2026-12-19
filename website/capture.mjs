import { chromium } from 'playwright'
import { presets } from './animations/presets.js'
import assert from 'node:assert/strict'
import fs from 'node:fs'
const dir = 'shots/motion/',
  errors = []
fs.mkdirSync(dir, { recursive: true })
const b = await chromium.launch({
  channel: 'chrome',
  args: ['--enable-unsafe-swiftshader'],
})
const keys = [
  '00-Opening',
  '01-Puzzle-Assembly',
  '02-Photo-Collage',
  '03-Paper-Cutout',
  '04-Book-Opening',
  '05-Floating-Letters',
  '06-Handwritten-Diary',
  '07-Train-Journey',
  '08-Moon-Clock',
  '09-Window-Memories',
  '10-Mobile-Experience',
]
async function run(n, mobile = false) {
  const before = n < 0,
    i = n === 10 ? 9 : Math.max(1, n),
    size = mobile ? { width: 390, height: 844 } : { width: 960, height: 600 }
  const ctx = await b.newContext({
    viewport: size,
    hasTouch: mobile,
    recordVideo: { dir, size },
  })
  const page = await ctx.newPage(),
    wait = (ms) => page.waitForTimeout(ms),
    click = (s) => page.locator('#' + s).click()
  page.on('pageerror', (e) => errors.push(String(e)))
  page.on('console', (m) => {
    if (m.type() === 'error') errors.push(m.text())
  })
  await page.route('**/api/letter', async (r) => {
    const response = await r.fetch(),
      data = await response.json()
    data.animationPreset = Object.values(presets).flat()[i - 1]
    await r.fulfill({ json: data })
  })
  await page.goto('http://127.0.0.1:5180/')
  if (n > 0 && n !== 10)
    await page
      .locator('#bypass')
      .click({ timeout: 1600 })
      .catch(() => {})
  await page.waitForSelector('[data-phase=home]')
  await wait(480)
  await page.fill('input', ['Nut', 'Fon', 'Dao'][Math.floor((i - 1) / 3)])
  await wait(300)
  await page.press('input', 'Enter')
  await page.waitForSelector('#open')
  await wait(1250)
  if (n !== 0) {
    await click('open')
    await page.waitForSelector('#action')
    await wait(950)
    assert.equal(
      await page.getAttribute('body', 'data-preset'),
      Object.values(presets).flat()[i - 1],
    )
    await click('action')
    await wait(i >= 7 ? 2050 : 1200)
    if (
      !before &&
      [2, 5, 9].includes(i) &&
      (await page.locator('#film').count())
    ) {
      await click('film')
      await wait(1200)
      await click('filmNext')
      await wait(750)
      await click('filmZoom')
      await wait(1250)
      await click('filmClose')
    }
    if (await page.locator('#all').count()) await click('all')
    await wait(740)
    await click('end')
    await page.waitForSelector('#again')
    await wait(1450)
  }
  await ctx.close()
  const name = before
    ? 'Before'
    : (mobile && n !== 10 ? 'mobile-' : '') + keys[n]
  fs.renameSync(await page.video().path(), dir + name + '.webm')
  console.log(name)
}
try {
  if (process.argv[2] === 'before') await run(-1)
  else {
    const q = process.argv.slice(2).map(Number)
    await Promise.all(
      [0, 1, 2].map(async () => {
        while (q.length) {
          const n = q.shift()
          await run(Math.abs(n), n === 10 || n < 0)
        }
      }),
    )
  }
  assert.deepEqual(errors, [])
} finally {
  console.log(errors)
  await b.close()
}

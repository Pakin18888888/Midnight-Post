import { chromium } from 'playwright'
import assert from 'node:assert/strict'
const browser = await chromium.launch({
  channel: 'chrome',
  args: ['--enable-unsafe-swiftshader'],
})
try {
  const page = await browser.newPage({
    viewport: { width: 360, height: 740 },
    hasTouch: true,
  })
  const errors = []
  page.on('pageerror', (e) => errors.push(e.message))
  await page.route('**/api/letter', async (route) => {
    const response = await route.fetch()
    const row = await response.json()
    if (row) row.letter = Array.from({ length: 10 }, () => row.letter).flat()
    await route.fulfill({ json: row })
  })
  await page.goto('http://127.0.0.1:5180/')
  await page.tap('#bypass')
  await page.waitForSelector('body[data-phase=home]')
  const sound = page.locator('#sound')
  assert.equal(await sound.getAttribute('aria-pressed'), 'false')
  await sound.tap()
  assert.equal(await sound.getAttribute('aria-pressed'), 'true')
  await sound.tap()
  const stats = []
  for (let i = 0; i < 3; i++) {
    await page.fill('input', '  fON  ')
    await page.press('input', 'Enter')
    await page.tap('#open')
    await page.tap('#skip')
    await page.waitForSelector('article')
    assert.equal(await page.locator('article p').count(), 40)
    await page.tap('#end')
    await page.tap('#jump')
    await page.waitForSelector('#again')
    await page.tap('#close')
    await page.waitForTimeout(900)
    stats.push(
      JSON.parse(await page.locator('#stage').getAttribute('data-stats')),
    )
  }
  console.log(stats, errors)
  assert.deepEqual(errors, [])
  assert.equal(stats[2].geometries, stats[1].geometries)
  assert.equal(stats[2].textures, stats[1].textures)
} finally {
  await browser.close()
}

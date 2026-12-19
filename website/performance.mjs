import { chromium } from 'playwright'
const browser = await chromium.launch({
  channel: 'chrome',
  args: ['--enable-unsafe-swiftshader'],
})
try {
  let page = await browser.newPage({
    viewport: { width: 390, height: 844 },
    isMobile: true,
    hasTouch: true,
  })
  const loaded = new Set()
  page.on('response', (res) => {
    if (res.url().endsWith('.glb') && res.ok())
      loaded.add(res.url().split('/').pop())
  })
  await page.goto('http://127.0.0.1:5180/')
  await page.waitForSelector('#loading', { state: 'detached' })
  let cdp = await page.context().newCDPSession(page)
  async function sample() {
    await cdp.send('HeapProfiler.collectGarbage')
    console.log(
      await page.evaluate(async () => {
        const stage = document.querySelector('#stage'),
          init = Number(stage.dataset.frames)
        let count = 0,
          now = performance.now()
        while (performance.now() - now < 2200) {
          await new Promise(requestAnimationFrame)
          count++
        }
        return {
          fps: Math.round(
            ((Number(stage.dataset.frames) - init) * 1000) /
              (performance.now() - now),
          ),
          quality: document.body.dataset.quality,
          ...JSON.parse(stage.dataset.stats),
          browserFramesPerSecond: Math.round(
            (count * 1000) / (performance.now() - now),
          ),
          heap: performance.memory.usedJSHeapSize,
          canvases: document.querySelectorAll('canvas').length,
        }
      }),
    )
  }
  await page.waitForSelector('[data-phase=home]')
  await sample()
  for (const name of ['Nut', 'Fon', 'Dao']) {
    await page.fill('input', name)
    await page.tap('form button')
    await page.tap('#open')
    await page.waitForSelector('#action')
    await page.waitForTimeout(1300)
    await sample()
    await page.tap('#close')
    await page.waitForSelector('input')
  }
  await page.waitForTimeout(850)
  await sample()
  console.log([...loaded])
  await page.close()
  page = await browser.newPage({ viewport: { width: 1440, height: 900 } })
  cdp = await page.context().newCDPSession(page)
  await page.goto('http://127.0.0.1:5180/')
  await page.waitForSelector('#loading', { state: 'detached' })
  await page.waitForSelector('[data-phase=home]')
  await sample()
} finally {
  await browser.close()
}

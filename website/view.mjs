import { chromium } from 'playwright'
const b = await chromium.launch({
  channel: 'chrome',
  args: ['--enable-unsafe-swiftshader'],
})
const p = await b.newPage({ viewport: { width: 1120, height: 720 } })
p.on('console', (m) => console.log(m.text().slice(0, 200)))
p.on('pageerror', (e) => console.log(e))
await p.goto('http://127.0.0.1:5180')
await p.waitForTimeout(4100)
await p.screenshot({ path: 'shots/minimal-redesign/home.jpg' })
await p.setViewportSize({ width: 390, height: 844 })
await p.waitForTimeout(600)
await p.screenshot({ path: 'shots/minimal-redesign/phone.jpg' })
await b.close()

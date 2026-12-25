import { createServer } from 'vite'
import { chromium, webkit } from 'playwright'
import fs from 'node:fs'
import assert from 'node:assert/strict'
process.env.MIDNIGHT_TEST = '1'
const server = await createServer({ server: { port: 5228, hmr: false } })
await server.listen()
const browser = process.argv.includes('--webkit')
  ? await webkit.launch()
  : await chromium.launch({ channel: 'chrome' })
const url = 'http://127.0.0.1:5228/'
try {
  const a = await browser.newPage(),
    p = await browser.newPage({
      viewport: { width: 390, height: 844 },
      reducedMotion: 'reduce',
    })
  for (const page of [a, p]) {
    page.setDefaultTimeout(12000)
    page.on('pageerror', (e) => console.log(e.message))
  }
  await a.goto(url + 'admin/login')
  await a.fill('[name=email]', 'admin@localhost.test')
  await a.fill(
    '[name=password]',
    fs.readFileSync('../.midnight-local/test-only/login.txt', 'utf8'),
  )
  await a.click('.login button')
  await a.click('[data-do=nav7]')
  await a.selectOption('[name=scheduled]', 'on')
  await a.fill(
    '[name=opensAt]',
    new Date(Date.now() + 10 * 86400000 + 25200000).toISOString().slice(0, 16),
  )
  a.on('dialog', (d) => d.accept())
  await a.click('[data-do=settings]')
  await a.waitForSelector('output:not(:empty)')
  await p.goto(url + 'l/test')
  await p.waitForSelector('.digits')
  for (const [width, height] of [
    [360, 740],
    [1280, 800],
    [390, 700],
  ]) {
    await p.setViewportSize({ width, height })
    const metrics = await p.locator('.waitBody').evaluate((el) => {
      const rect = el.getBoundingClientRect()
      return [
        Math.abs(rect.top + rect.height / 2 - innerHeight / 2),
        el.scrollWidth - el.clientWidth,
        el.textContent.includes('คินมีจดหมายมาส่ง'),
        !!el.querySelector('footer'),
      ]
    })
    console.log(width, metrics)
    assert.ok(metrics[0] < 2 && metrics[1] <= 1 && metrics[2] && !metrics[3])
    await p.screenshot({ path: 'shots/season/kin-' + width + '.png' })
  }
  const post = async (data) =>
    (await p.request.post(url + 'api/post', { data })).json()
  assert.equal((await post({ op: 'open', name: 'Nut' })).waiting, true)
  console.log('Gate OK')
  await a.selectOption('[name=scheduled]', 'off')
  await Promise.all([
    a.waitForResponse((r) => r.url().endsWith('api/post')),
    a.click('[data-do=settings]'),
  ])
  await p.reload()
  await p.waitForSelector('canvas')
  await p.goto(url+"l/demo-0")
  await p.fill('input', 'Nut')
  await p.press('input', 'Enter')
  await p.click('#open')
  for (let i = 0; i < 3; i++) await p.click('#next')
  await p.click((await p.locator('#end').count()) ? '#end' : '#next')
  await p.click('.responses button:first-child')
  await p.waitForSelector('.responses [aria-pressed=true]')
  await p.click('.responses button:nth-child(2)')
  await p.fill('textarea', 'test <b>reply</b>')
  await p.click('.replyBox button')
  await p.waitForSelector('.responses button:nth-child(2):disabled')
  await p.screenshot({ path: 'shots/season/reply.png' })
  await a.click('[data-do=nav0]')
  await a.click('.inbox summary')
  assert.equal(await a.textContent('.inbox article p'), 'test <b>reply</b>')
  assert.equal(await a.locator('.inbox article').count(), 1)
  for (const width of [320, 390, 768]) {
    await a.setViewportSize({ width, height: 820 })
    assert(
      await a.evaluate(
        () => document.documentElement.scrollWidth <= innerWidth,
      ),
    )
    await a.click('#deskMenu')
    assert.equal(await a.locator('#deskNav button:visible').count(), 9)
    if (width === 390)
      await a.screenshot({ path: 'shots/season/admin-nav.png' })
    await a.click('#deskMenu')
  }
  await a.setViewportSize({ width: 390, height: 844 })
  await a.screenshot({ path: 'shots/season/admin-mobile.png' })
  await a.click('[data-photo="0"]')
  const [download] = await Promise.all([
    a.waitForEvent('download'),
    a.click('.replyArt a'),
  ])
  await download.saveAs('shots/season/export.png')
  await a.click('.replyArt button:last-child')
  const sizes = await a.evaluate(async () => {
    const { drawReply } = await import('/reply-image.js')
    const sizes = []
    for (const text of [
      '',
      'ขอบคุณที่อยู่ข้างกันมาตลอดนะ ปีหน้าไปเที่ยวด้วยกันอีกนะ',
      'สวัสดี'.repeat(200),
    ]) {
      const blob = await drawReply({
        name: 'ตัวอย่าง',
        at: Date.now(),
        text,
        heart: true,
      })
      const img = await createImageBitmap(blob)
      sizes.push([img.width, img.height])
      if (sizes.length === 2) {
        const c = document.createElement('canvas')
        c.width = 432
        c.height = 540
        c.getContext('2d').drawImage(img, 0, 0, 432, 540)
        window.samplePng = c.toDataURL()
      }
    }
    return sizes
  })
  fs.writeFileSync(
    'shots/season/sample.png',
    Buffer.from(
      (await a.evaluate(() => window.samplePng)).split(',')[1],
      'base64',
    ),
  )
  console.log(sizes)
  assert(sizes[2][1] > 1350)
  await a.click('.tools button[value=favorite]')
  await a.waitForSelector('button[value=favorite][aria-pressed=true]')
  await a.selectOption('.tools select[aria-label="ขนาด"]', { index: 1 })
  for (const mode of ['zip', 'grid']) {
    const [file] = await Promise.all([
      a.waitForEvent('download'),
      a.click('button[value=' + mode + ']'),
    ])
    assert(!(await file.failure()))
  }
  await a.click('button[value=test]')
  await a.fill('.rehearse input', 'Nut')
  await a.click('.rehearse form button')
  await a.frameLocator('.rehearse iframe').locator('.story').waitFor()
  await a.click('.rehearse>button')
  await a.click('button[value=clock]')
  await a.waitForSelector('.newDawn strong', { timeout: 18000 })
  await a.click('.newDawn button')
  console.log('Flags, ZIP, gallery, rehearsal and midnight OK')
  await a.click('#deskMenu')
  await a.click('[data-do=nav0]')
  const first = a.locator('#panel [data-do=edit]').first()
  await first.click()
  const title = a.locator('#fields input[name=title]').first()
  const original = await title.inputValue()
  await title.fill('Recovery test')
  await a.waitForFunction(() =>
    document.querySelector('#saved')?.textContent.includes('เก็บร่าง'),
  )
  await a.click('#deskMenu')
  await a.click('[data-do=nav0]')
  await first.click()
  assert.equal(await title.inputValue(), original)
  await a.click('#extras summary')
  await a.click('#past button')
  assert.equal(await title.inputValue(), 'Recovery test')
  console.log('Published version retained, unsent draft restored')
  await a.evaluate(() => window.dispatchEvent(new Event('expired')))
  await a.fill('#reauth [name=email]', 'admin@localhost.test')
  await a.fill(
    '#reauth [name=password]',
    fs.readFileSync('../.midnight-local/test-only/login.txt', 'utf8'),
  )
  await a.click('#reauth button')
  await a.waitForSelector('#reauth', { state: 'detached' })
  assert.equal(await title.inputValue(), 'Recovery test')
  await a.click('#deskMenu')
  await a.click('[data-do=nav8]')
  await a.waitForSelector('.login')
  console.log('Login, reaction, reply, inbox, logout OK')
} finally {
  await browser.close()
  await server.close()
  await globalThis.__midnightPG?.close()
}

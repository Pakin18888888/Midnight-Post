import { presets } from './animations/presets.js'
import sharp from 'sharp'
import { chromium } from 'playwright'
import assert from 'node:assert/strict'
const b = await chromium.launch({
  channel: 'chrome',
  args: ['--enable-unsafe-swiftshader'],
})
const p = await b.newPage({ viewport: { width: 1280, height: 800 } })
const errors = []
p.on('console', (m) => {
  if (['error', 'warning'].includes(m.type())) errors.push(m.text())
})
p.on('pageerror', (e) => errors.push(e.message))
p.setDefaultTimeout(20000)
async function capture(n, delay = 0) {
  await p.waitForTimeout(delay)
  await p.screenshot({
    path: 'shots/minimal-redesign/' + n + '.jpg',
    quality: 91,
  })
  console.log(n, await p.getAttribute('body', 'data-phase'))
}
const wait = (n) => p.waitForSelector('body[data-phase="' + n + '"]')
try {
  await p.route('**/envelope.glb', async (r) => {
    await new Promise((done) => setTimeout(done, 1200))
    await r.continue()
  })
  await p.goto('http://127.0.0.1:5180/', { waitUntil: 'domcontentloaded' })
  await capture('loading', 480)
  await wait('intro')
  await capture('intro', 770)
  await wait('home')
  await p.evaluate(async () => {
    const { tile } = await import('/components/puzzle.js')
    for (const cols of [3, 4]) {
      const edges = new Map()
      for (let i = 0; i < cols; i++)
        for (let j = 0; j < 2; j++) {
          const g = tile(i, j, cols, 2, cols === 3)
          const { position, uv } = g.attributes
          for (let k = 0; k < position.count; k++) {
            const x = i + position.getX(k) + 0.5,
              y = j + position.getY(k) + 0.5
            if (
              Math.abs(uv.getX(k) - x / cols) > 1e-5 ||
              Math.abs(uv.getY(k) - y / 2) > 1e-5
            )
              throw Error('UV')
            const key = Math.round(x * 1000) + ',' + Math.round(y * 1000)
            if (!edges.has(key)) edges.set(key, new Set())
            edges.get(key).add(i + cols * j)
          }
          g.dispose()
        }
      for (const [key, set] of edges) {
        const [x, y] = key.split(',').map(Number)
        if (x > 0 && x < cols * 1000 && y > 0 && y < 2000 && set.size < 2)
          throw Error('edge ' + key)
      }
    }
  })
  for (const [width, height] of [
    [360, 740],
    [390, 844],
    [430, 932],
    [768, 1024],
    [1024, 768],
    [1440, 900],
    [1920, 1080],
    [1280, 800],
  ]) {
    await p.setViewportSize({ width, height })
    await capture('home-' + width, 370)
    assert(
      await p.evaluate(() => {
        const r = document.querySelector('form button').getBoundingClientRect()
        return r.bottom <= innerHeight && r.left >= 0 && r.right <= innerWidth
      }),
    )
  }
  let selected
  const dir = 'shots/minimal-redesign/'
  await p.route('**/api/letter', async (route) => {
    const r = await route.fetch(),
      row = await r.json()
    row.animationPreset = selected
    await route.fulfill({ json: row })
  })
  for (const [i, name] of ['Nut', 'Fon', 'Dao'].entries()) {
    for (const [j, preset] of Object.values(presets)[i].entries()) {
      selected = preset
      const key =
        String(i * 3 + j + 1).padStart(2, '0') +
        '-' +
        preset.replaceAll(' ', '-')
      await p.fill('input', name)
      await p.press('input', 'Enter')
      await p.waitForSelector('#open')
      if (i + j === 0) {
        await capture('found', 740)
        await p.click('#open')
        await capture('envelope', 575)
        await wait('journey')
        await p.click('#undo')
        await wait('found')
        assert.equal(await p.textContent('h1'), 'ถึงนัท')
      }
      await p.click('#open')
      await wait('journey')
      assert.equal(await p.getAttribute('body', 'data-preset'), preset)
      const frames = []
      async function shot(n, ms) {
        const f = key + '-' + n
        await capture(f, ms)
        frames.push({
          input: await sharp(dir + f + '.jpg')
            .resize(400, 250)
            .toBuffer(),
          left: 400 * (n % 3),
          top: 250 * Math.floor(n / 3),
        })
      }
      await shot(0, 160)
      await shot(1, [365, 710, 970][i])
      await shot(2, [480, 610, 790][i])
      await wait('reading')
      await shot(3, 820)
      await p.click('#action')
      await shot(4, [370, 390, 1390][i])
      if (i !== 1) await p.click('#all')
      await p.click('#end')
      await capture(key+'-finale',[380,1150,800][i])
      await p.waitForSelector('#again')
      assert.equal(await p.textContent('strong'),'00:00')
      await shot(5, 720)
      await sharp({
        create: { width: 1200, height: 500, channels: 3, background: 'black' },
      })
        .composite(frames)
        .jpeg({ quality: 93 })
        .toFile(dir + key + '.jpg')
      await p.click('#again')
    }
  }
  assert.deepEqual(errors, [])
} finally {
  console.log(errors)
  await b.close()
}

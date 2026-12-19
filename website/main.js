import './motion.css'
import { connect, cue } from './animations/score.js'
import { lineMotion } from './animations/cinema.js'
import './style.css'
import { kinetic, textReveal } from './animations/poster.js'
import { resolve, titles, films } from './animations/presets.js'
import { gsap } from 'gsap'
import * as scene from './scene.js'
import { sender, year } from './config.js'

const $ = (s) => document.querySelector(s),
  main = $('main'),
  clock = $('#clock'),
  sound = $('#sound')
const esc = (s) =>
  String(s)
    .replaceAll('&', '&amp;')
    .replaceAll('<', '&lt;')
    .replaceAll('>', '&gt;')
    .replaceAll('"', '&quot;')
let entry,
  person,
  step = 0,
  mode = 'home',
  busy = false,
  turned = false,
  request,
  serial = 0,
  typing,
  track,
  ctx,
  beat,
  enabled = false
function audio() {
  clearInterval(beat)
  track?.pause()
  track = null
  sound.setAttribute('aria-pressed', enabled)
  sound.setAttribute('aria-label', enabled ? 'ปิดเสียง' : 'เปิดเสียง')
  sound.innerHTML =
    '<svg width="23" height="23" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linecap="round"><path d="M3 9H7L12 5V19L7 15H3Z M16 9Q19 12 16 15 M19 6Q25 12 19 18"/>' +
    (enabled
      ? ''
      : '<path d="M2 2L22 22" stroke-width="3" stroke="#151d42"/><path d="M2 2L22 22"/>') +
    '</svg>'
  if (!enabled) {
    connect(null)
    ctx?.suspend()
    return
  }
  ctx ??= new AudioContext()
  ctx.resume()
  connect(ctx)
  if (person?.music) {
    track = new Audio(person.music)
    track.loop = true
    track.play().catch(() => {})
    return
  }
  ctx ??= new AudioContext()
  ctx.resume()
  let i = 0
  function chime() {
    if (document.hidden) return
    const o = ctx.createOscillator(),
      g = ctx.createGain(),
      t = ctx.currentTime
    o.frequency.value = [392, 493.88, 587, 740, 659, 587, 493.88, 440][i++ % 8]
    g.gain.setValueAtTime(0.026, t)
    g.gain.exponentialRampToValueAtTime(0.0001, t + 1.7)
    o.connect(g).connect(ctx.destination)
    o.start()
    o.stop(t + 1.8)
  }
  chime()
  beat = setInterval(chime, 980)
}
audio()
sound.onclick = () => {
  enabled = !enabled
  audio()
}
function date(end = false) {
  $('strong').textContent = end ? '00:00' : '23:59'
  $('small').textContent = end ? '1 มกราคม ' + year : '31 ธันวาคม ' + (year - 1)
}

const body = document.body
const phase = (name) => (body.dataset.phase = name)
const btn = (id, text, cls = '') =>
  '<button id="' + id + '" class="' + cls + '">' + text + '</button>'
function render(html) {
  clearInterval(typing)
  for (const n of main.querySelectorAll('*')) gsap.killTweensOf(n)
  main.innerHTML = html
  main.scrollTop = 0
}
function home(replay = false) {
  serial++
  request?.abort()
  document.querySelector('.reel')?.close()
  entry?.progress(1)
  entry?.kill()
  person = null
  step = 0
  busy = false
  mode = 'home'
  phase('home')
  body.className = ''
  delete body.dataset.theme
  delete body.dataset.preset
  date()
  audio()
  render(
    '<h1 class="poster"><span class="word"><b>MIDNIGHT</b></span><span class="word"><b>POST</b><em>One wish<br>at midnight.</em></span><i class="sweep"></i></h1><div class="homecopy"><label for="name">มีจดหมายปีใหม่มาส่ง</label><form autocomplete="off"><input id="name" maxlength="120" autocomplete="off" placeholder="ชื่อเล่นของคุณ" autocapitalize="off" spellcheck="false" enterkeyhint="search"><button>ตามหาจดหมาย <span>↗</span></button></form><div id="error" role="status"></div></div>',
  )
  $('form').onsubmit = search
  const input = $('#name')
  input.onfocus = () => scene.focus(true)
  input.onblur = () => scene.focus(false)
  input.oninput = (e) => {
    if (!e.isComposing && !scene.reduced)
      $('#light').animate(
        [{ filter: 'brightness(1.38)' }, { filter: 'brightness(1)' }],
        { duration: 360 },
      )
  }
  if (replay && !scene.reduced) {
    entry = kinetic(true)
    scene.intro(true)
  }
}
async function search(e) {
  e.preventDefault()
  if (busy) return
  const id = serial,
    input = $('input')
  busy = true
  request = new AbortController()
  try {
    const response = await fetch('/api/letter', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        name: input.value,
        token: location.hash.slice(1),
      }),
      signal: request.signal,
      cache: 'no-store',
    })
    if (!response.ok) throw Error()
    const row = await response.json()
    if (id !== serial) return
    if (!row) {
      if (!scene.reduced)
        $('form').animate(
          [
            { borderColor: '#b9e8ff', translate: '-3px' },
            { translate: '2px' },
            { translate: '0' },
          ],
          { duration: 360 },
        )
      $('#error').textContent = 'ดาวยังหาซองนี้ไม่เจอ ลองใช้ชื่อที่' + sender + 'เรียกดูนะ'
      input.focus()
      return
    }
    if (row.scenes?.some((s) => s.text != null)) {
      row.letter = row.scenes.map((s, i) => s.text ?? row.letter[s.index ?? i])
      row.scenes.forEach((s, i) => (s.index = i))
    }
    row.images ??= []
    if (!scene.reduced) {
      const rect = input.getBoundingClientRect(),
        target = $('#stage').getBoundingClientRect()
      const tag = document.createElement('span')
      tag.textContent = row.displayName
      tag.style.cssText =
        'position:fixed;z-index:9;pointer-events:none;left:' +
        rect.left +
        'px;top:' +
        rect.top +
        'px'
      body.append(tag)
      const x = target.left + target.width * 0.5 - rect.left,
        y = target.top + target.height * 0.55 - rect.top
      tag.animate(
        [
          { transform: 'translate(0,0)' },
          { transform: 'translate(' + x / 2 + 'px,' + (y / 2 - 65) + 'px)' },
          { transform: 'translate(' + x + 'px,' + y + 'px)', opacity: 0 },
        ],
        { duration: 860 },
      ).onfinish = () => tag.remove()
      cue('whoosh')
    }
    if (!scene.reduced) {
      const r = input.getBoundingClientRect(),
        dest = $('#stage').getBoundingClientRect()
      const svg = document.createElementNS('http://www.w3.org/2000/svg', 'svg')
      svg.style.cssText =
        'position:fixed;inset:0;width:100%;height:100%;pointer-events:none;z-index:6'
      const path = document.createElementNS(svg.namespaceURI, 'path')
      path.setAttribute(
        'd',
        'M' +
          r.left +
          ' ' +
          r.bottom +
          ' q ' +
          r.width +
          ' 0 ' +
          (dest.left + dest.width * 0.5 - r.left) +
          ' ' +
          (dest.top + dest.height * 0.5 - r.bottom),
      )
      path.style.cssText =
        'stroke:#b9e8ff;fill:none;stroke-dasharray:1;stroke-width:1.2'
      path.setAttribute('pathLength', '1')
      svg.append(path)
      body.append(svg)
      path.animate([{ strokeDashoffset: 1 }, { strokeDashoffset: -1 }], {
        duration: 1040,
      }).onfinish = () => svg.remove()
    }
    person = row
    mode = 'found'
    audio()
    document.body.dataset.phase = 'found'
    entry?.progress(1)
    scene.address(row)
    render(
      '<em>For you,</em><h1>ถึง' +
        esc(row.displayName) +
        '</h1><p>แตะตราครั่งเพื่อเปิดจดหมาย</p><nav>' +
        btn('open', 'เปิดซอง') +
        btn('close', 'ปิดจดหมาย', 'quiet') +
        '</nav>',
    )
    $('#open').focus()
  } catch {
    if (id === serial) $('#error').textContent = 'ติดต่อไปรษณีย์ไม่ได้ ลองอีกครั้งนะ'
  } finally {
    if (id === serial) busy = false
  }
}
const actionTitle = {
  arcade: 'เลื่อนภาพ',
  memory: 'พลิกหน้า',
  universe: 'มองผ่านหน้าต่าง',
}
const closing = { arcade: 'ชิ้นสุดท้าย', memory: 'หน้าถัดไป', universe: 'สถานีถัดไป' }
const close = btn('close', 'ปิดจดหมาย', 'minor')
function title() {
  return '<h1 class="title">' + titles[person.theme] + '</h1>'
}
async function open() {
  if (mode !== 'found' || busy) return
  const id = ++serial
  mode = 'opening'
  busy = true
  phase('opening')
  body.dataset.preset = resolve(person).name
  render(
    title() +
      '<nav>' +
      btn('undo', 'ย้อนกลับ', 'minor') +
      btn('skip', 'ข้ามแอนิเมชัน →') +
      close +
      '</nav>',
  )
  try {
    await scene.reveal(person)
  } catch (e) {
    if (id !== serial) return
    console.warn('อ่านแบบภาพนิ่ง', e)
    scene.stop()
    body.dataset.theme = person.theme
  }
  if (id !== serial) return
  busy = false
  read(person.storyMode)
}
function undo() {
  if (mode !== 'opening') return
  serial++
  busy = false
  scene.stop()
  delete body.dataset.theme
  phase('found')
  mode = 'found'
  scene.address(person)
  render(
    '<em>For you,</em><h1>ถึง' +
      esc(person.displayName) +
      '</h1><nav>' +
      btn('open', 'เปิดซอง') +
      close +
      '</nav>',
  )
}
function read(type) {
  mode = type
  phase('reading')
  const paper = mode === 'letter',
    p = resolve(person),
    kind = person.theme
  body.className = paper ? 'paper' : 'cut'
  const action =
    person.enableInteraction === false
      ? ''
      : btn(
          'action',
          {
            'Puzzle Assembly': 'ต่อชิ้นสุดท้าย',
            'Floating Letters': 'เลือกจดหมาย',
            'Moon Clock Journey': 'หมุนนาฬิกา',
            'Window Memories': 'เลื่อนความทรงจำ',
          }[p.name] || actionTitle[kind],
          'minor',
        ) +
        (person.memoryPresentation === 'filmstrip' ||
        (!person.memoryPresentation && p.motion === 1)
          ? btn('film', 'ดูฟิล์ม', 'minor')
          : '')
  const back = btn('back', '← ย้อนกลับ', 'minor'),
    next = btn('end', 'ข้ามปีด้วยกัน →')
  if (paper) {
    const paragraphs = person.letter
      .map(
        (t, i) =>
          '<p>' +
          esc(t) +
          '</p>' +
          (person.images[i]
            ? '<img alt="ภาพความทรงจำ" src="' + esc(person.images[i]) + '">'
            : ''),
      )
      .join('')
    const extra = person.images
      .slice(person.letter.length)
      .map((src) => '<img alt="ภาพความทรงจำ" src="' + esc(src) + '">')
      .join('')
    const picture =
      kind === 'memory'
        ? ''
        : '<img class="insert" alt="" src="' + films[kind] + '">'
    render(
      '<div class="topline">' +
        action +
        close +
        '</div><article tabindex="0">' +
        title() +
        picture +
        '<b>ถึง' +
        esc(person.displayName) +
        '</b>' +
        paragraphs +
        extra +
        '<footer>จาก ' +
        esc(sender) +
        '</footer></article><nav>' +
        (person.storyMode === 'cinematic' ? back : '') +
        next +
        '</nav>',
    )
    textReveal($('article'), p.type, scene.reduced, p.speed)
  } else {
    const line = person.letter[person.scenes[step].index]
    render(
      '<div class="topline"><small>0' +
        (step + 1) +
        ' / 0' +
        person.scenes.length +
        '</small>' +
        action +
        '</div>' +
        title() +
        '<div id="story" tabindex="0" role="button" aria-label="' +
        esc(line) +
        '"></div><nav>' +
        (step ? back : '') +
        (step === person.scenes.length - 1 ? next : btn('next', 'ถัดไป →')) +
        '</nav><div class="links">' +
        btn('all', 'อ่านรวดเดียว', 'minor') +
        close +
        '</div>',
    )
    const story = $('#story')
    const finish = () => {
      clearInterval(typing)
      story.textContent = line
      gsap.getTweensOf(story).forEach((t) => t.progress(1))
    }
    story.onclick = finish
    story.onkeydown = (e) => {
      if (['Enter', ' '].includes(e.key)) finish()
    }
    textReveal($('.title'), p.type, scene.reduced, p.speed)
    const data = person.scenes[step]
    const emotion =
      data.emotion ||
      person.typographyStyle ||
      { arcade: 'funny', memory: 'nostalgic', universe: 'romantic' }[kind]
    scene.mood(data, person)
    if (scene.reduced) finish()
    else if (p.type === 1) {
      const parts = Array.from(
        new Intl.Segmenter('th', { granularity: 'grapheme' }).segment(line),
        (x) => x.segment,
      )
      typing = setInterval(() => {
        story.textContent += parts.shift()
        if (!parts.length) finish()
      }, 24 / p.speed)
    } else {
      story.textContent = line
      lineMotion(story, emotion, p.speed, p.intensity)
    }
  }
}
function action() {
  if (!$('#action')) return
  if (
    person.theme === 'arcade' &&
    mode === 'cinematic' &&
    step < person.scenes.length - 1
  ) {
    advance(1)
    return
  }
  scene.turn()
}
async function end() {
  if (mode === 'final' || mode === 'end') return
  const id = ++serial
  mode = 'final'
  phase('final')
  body.className = ''
  render(
    '<em>' +
      closing[person.theme] +
      '</em><h1>' +
      year +
      '</h1>' +
      btn('jump', 'ข้าม →', 'minor'),
  )
  await scene.finish()
  if (id !== serial) return
  date(true)
  cue('year')
  phase('ending')
  mode = 'end'
  const head = {
    arcade: 'Pieces of Us',
    memory: 'A New Chapter',
    universe: 'The Midnight Express',
  }[person.theme]
  render(
    '<em>' +
      head +
      ' — ' +
      year +
      '</em><h1>Happy New Year<br>' +
      esc(person.displayName) +
      '</h1><p>' +
      esc(person.endingMessage) +
      '</p><footer>จาก ' +
      esc(sender) +
      '</footer><nav>' +
      btn('again', 'อ่านอีกครั้ง ↗') +
      close +
      '</nav>',
  )
  const p = resolve(person)
  textReveal($('h1'), p.end, scene.reduced, p.speed)
  if (!scene.reduced) lineMotion($('main p'), 'finalWish', p.speed, p.intensity)
}
let last = -Infinity
function advance(delta) {
  if (delta === 1 && performance.now() - last < 270) return
  last = delta === 1 ? performance.now() : -Infinity
  if (mode !== 'letter')
    step = Math.max(0, Math.min(person.scenes.length - 1, step + delta))
  scene.turn(step)
  read('cinematic')
}
function reset(replay = false) {
  scene.stop()
  last = -Infinity
  home(replay)
}
const actions = {
  film: async () => {
    const current = person
    const m = await import('./components/film.js')
    if (current === person && !$('.reel')) m.show(person, scene.reduced)
  },
  open,
  undo,
  skip: scene.skip,
  jump: scene.skip,
  action,
  next: () => advance(1),
  back: () => advance(-1),
  all: () => read('letter'),
  end,
  close: () => reset(),
  again: () => reset(true),
}
main.onclick = (e) => actions[e.target.closest('button')?.id]?.()
document.addEventListener('visibilitychange', () => {
  if (document.hidden) {
    ctx?.suspend()
    track?.pause()
  } else if (enabled) {
    if (track) track.play().catch(() => {})
    ctx?.resume()
  }
})
let start = 0
$('#stage').onpointerdown = (e) => {
  start = e.clientX
  $('#stage').setPointerCapture(e.pointerId)
}
$('#stage').onpointerup = (e) => {
  if (!person || person.enableInteraction === false) return
  if (mode === 'found') open()
  else if (
    resolve(person).name === 'Floating Letters' &&
    Math.abs(start - e.clientX) < 20 &&
    $('#action')
  ) {
    const box = e.currentTarget.getBoundingClientRect()
    step = Math.min(
      person.scenes.length - 1,
      Math.max(
        0,
        Math.floor(((start - box.left) / box.width) * person.scenes.length),
      ),
    )
    scene.turn(step)
    if (mode === 'cinematic') read(mode)
    else
      $('article')
        ?.querySelectorAll('p')
        [step]?.scrollIntoView({
          block: 'nearest',
          behavior: scene.reduced ? 'instant' : 'smooth',
        })
  } else if (
    (person?.theme === 'arcade' || resolve(person).motion === 2) &&
    mode === 'cinematic' &&
    e.clientX - start > 48
  )
    advance(-1)
  else if (
    start - e.clientX > 42 &&
    mode === 'cinematic' &&
    step < person.scenes.length - 1
  )
    advance(1)
  else action()
}
window.addEventListener('pagehide', () => {
  enabled = false
  reset()
})
window.addEventListener('pageshow', (e) => {
  if (e.persisted) reset()
})
window.addEventListener('popstate', () => reset())
window.addEventListener('hashchange', () => reset())
home()
phase('loading')
let bypass = scene.reduced
function ready() {
  if (body.dataset.phase === 'intro') phase('home')
  $('#bypass')?.remove()
}
$('#bypass').onclick = () => {
  bypass = true
  entry?.progress(1)
  $('#bypass')?.remove()
  if (!$('#loading')) ready()
}
scene.init().finally(() => {
  $('#loading').remove()
  phase('intro')
  if (bypass) return ready()
  cue('light')
  entry = scene.begin(ready) || kinetic(false, ready)
})

window.addEventListener('pointermove', (e) => {
  if (!scene.reduced && mode === 'home')
    $('#light').style.translate =
      (e.clientX / innerWidth - 0.5) * 17 +
      'px ' +
      (e.clientY / innerHeight - 0.5) * 14 +
      'px'
})

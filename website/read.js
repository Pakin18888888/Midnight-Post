import { controls } from './campus-controls.js'
import { readerCache } from './reader-cache.js'
let cache=readerCache()
import { responses } from './season.js'
import { emphasis } from './highlights.js'
import { musicContext, soundtrack } from './animations/music.js'
import { direct } from './story-motion.js'
let sequence, travel, tilesMotion
function stopMotion() {
  sequence?.kill()
  travel?.kill()
  tilesMotion?.kill()
  if (canvas.take) gsap.killTweensOf(canvas.take)
}
import { api, main, $, esc } from './post.js'
import { sky, names } from './sky.js'
import { tones } from './vignettes.js'
import { year, sender } from './config.js'
import { gsap } from 'gsap'
import { connect, cue } from './animations/score.js'
const reduced = matchMedia('(prefers-reduced-motion:reduce)').matches,
  preview = parent !== window && location.search === '?preview'
let current,
  index = 0,
  timer,
  ctx,
  enabled = false,
  mode,
  token = location.pathname.startsWith('/l/')
    ? location.pathname.slice(3)
    : ''
const button = (id, label) =>
  '<button id="' + id + '">' + esc(label) + '</button>'
main.innerHTML =
  '<canvas></canvas><header>✧　คืนส่งดาว <span>23:59</span>' +
  button('sound', 'เปิดเสียง') +
  '</header><div id="view"></div>'
const canvas = $('canvas'),
  view = $('#view')
sky(canvas)

const sound = $('#sound')
let personal
function playTrack() {
  if (!current.music) return
  personal = new Audio(current.music)
  personal.loop = true
  personal.volume = Math.min(1, Math.max(0, Number(current.volume ?? 0.6)))
  personal.onloadedmetadata = () => {
    if (personal && +current.offset < personal.duration)
      personal.currentTime = +current.offset
  }
  personal.onerror = () => {
    personal = null
    musicContext(enabled ? ctx : null)
  }
  musicContext(null)
  if (wanted) personal.play().catch(() => personal?.onerror?.())
}
document.addEventListener('visibilitychange', () => {
  if (personal)
    document.hidden || !wanted
      ? personal.pause()
      : personal.play().catch(() => {})
})
let wanted = true
function syncSound() {
  const playing = wanted && ctx?.state === 'running'
  if (playing !== enabled) {
    enabled = playing
    connect(playing ? ctx : null)
    musicContext(playing && !personal ? ctx : null)
    if (personal) playing ? personal.play().catch(() => {}) : personal.pause()
  }
  sound.textContent = playing ? 'ปิดเสียง' : 'เปิดเสียง'
  sound.setAttribute('aria-pressed', String(playing))
}
function startSound(event) {
  if (!wanted || enabled || event?.target?.closest?.('#sound')) return
  try {
    if (!ctx) {
      ctx = new AudioContext()
      ctx.onstatechange = syncSound
    }
    syncSound()
    if (!enabled) ctx.resume().then(syncSound).catch(syncSound)
  } catch {
    sound.disabled = true
    sound.textContent = 'ไม่มีเสียง'
  }
}
sound.onclick = () => {
  wanted = !enabled
  if (wanted) startSound()
  else {
    syncSound()
    ctx?.suspend().catch(() => {})
  }
}
for (const event of ['pointerdown', 'touchend', 'keydown', 'click'])
  window.addEventListener(event, startSound, { capture: true, passive: true })
// Native play() rejects cleanly where the browser requires a gesture.
function arrival() {
  const bytes = new ArrayBuffer(44 + 6400),
    v = new DataView(bytes)
  for (const [off, label] of [
    [0, 'RIFF'],
    [8, 'WAVEfmt '],
    [36, 'data'],
  ])
    for (let j = 0; j < label.length; j++)
      v.setUint8(off + j, label.charCodeAt(j))
  for (const [off, n] of [
    [4, 6436],
    [16, 16],
    [24, 8000],
    [28, 16000],
    [40, 6400],
  ])
    v.setUint32(off, n, true)
  for (const [off, n] of [
    [20, 1],
    [22, 1],
    [32, 2],
    [34, 16],
  ])
    v.setUint16(off, n, true)
  for (let j = 0; j < 3200; j++)
    v.setInt16(
      44 + j * 2,
      860 *
        Math.sin((Math.PI * j) / 3200) ** 2 *
        Math.sin((2 * Math.PI * 659 * j) / 8000),
      true,
    )
  const src =
    'data:audio/wav;base64,' +
    btoa(String.fromCharCode(...new Uint8Array(bytes)))
  const bell = new Audio(src)
  bell
    .play()
    .then(() => {
      if (!document.hidden) startSound()
      else bell.pause()
    })
    .catch(syncSound)
  sound.addEventListener(
    'click',
    () => {
      bell.pause()
    },
    { once: true },
  )
}
if (!document.hidden) arrival()
window.onpointermove = (e) => (canvas.dataset.x = e.clientX / innerWidth - 0.5)
function reset() {
  if (preview) {
    index = 0
    mode = current.storyMode
    show()
    return
  }
  clearTimeout(timer)
  location.reload()
}
window.addEventListener('pageshow', (e) => {
  if (e.persisted) reset()
})
window.onhashchange = reset
const next = () => {
  if (index < current.scenes.length - 1) {
    index++
    show()
  } else finish()
}
function go() {
  window.scrollTo({
    top: innerHeight,
    behavior: reduced ? 'instant' : 'smooth',
  })
}
let guestBrowser
function guestId(){
  if(guestBrowser)return guestBrowser
  const key='midnight.guest.v1'
  try{guestBrowser=localStorage.getItem(key)}catch{}
  if(!/^[a-f0-9]{64}$/.test(guestBrowser)){
    guestBrowser=Array.from(crypto.getRandomValues(new Uint8Array(32)),v=>v.toString(16).padStart(2,'0')).join('')
    try{localStorage.setItem(key,guestBrowser)}catch{}
  }
  return guestBrowser
}
const shared = location.pathname==='/'
async function home() {
  let status = {closed: !shared && !token}
  if (token)
    try {
      status = await api('status', { token })
    } catch {
      view.innerHTML =
        '<section><p>ติดต่อระบบไม่ได้ ลองใหม่อีกครั้งนะ</p>' +
        button('retry', 'ลองอีกครั้ง') +
        '</section>'
      $('#retry').onclick = () => location.reload()
      return
    }
  if (status.waiting) return reset()
  if (status.closed || status.starts) {
    view.innerHTML =
      '<section><h2>' +
      (status.closed ? 'ลิงก์นี้ปิดรับจดหมายแล้ว' : 'จดหมายฉบับนี้กำลังเดินทางมาหาคุณ') +
      '</h2><p></p></section>'
    if (status.starts)
      setInterval(() => {
        let n = Math.ceil((Date.parse(status.starts) - Date.now()) / 1000)
        if (n <= 0) reset()
        $('section p').textContent =
          Math.floor(n / 3600) +
          ' ชม. ' +
          (Math.floor(n / 60) % 60) +
          ' นาที ' +
          (n % 60) +
          ' วินาที'
      }, 1000)
    return
  }
  const ask = status.access !== 'pin'
  view.innerHTML =
    '<section class="intro"><em>Somewhere Between the Stars</em><h1>MIDNIGHT<br><i>POST</i></h1><p>ท่ามกลางดวงดาวมากมาย<br>มีจดหมายหนึ่งฉบับกำลังรอคุณอยู่</p>' +
    button('begin', 'เริ่มต้นการเดินทาง') +
    '</section><section id="who"><form autocomplete="off"><h2>คืนนี้ เราจะส่งจดหมายให้ใครดี?</h2>' +
    (ask
      ? '<input required maxlength="120" aria-label="ชื่อเล่น" placeholder="ชื่อเล่นของคุณ">'
      : '') +
    (['pin', 'both'].includes(status.access)
      ? '<input type="password" id="pin" inputmode="numeric" required placeholder="PIN">'
      : '') +
    (shared?'<small>จดหมายจากคินถึงทุกคน · พิมพ์ชื่อเล่นของคุณได้เลย</small>':'<small style="display:block">เมื่อเปิดอ่าน ผู้ส่งจะเห็นยอดเปิดและรู้ว่าไปถึงหน้าสุดท้ายหรือยัง</small>') +
    button('find', shared?'เปิดจดหมายจากคิน':'ตามหาจดหมาย') +
    '<p role="alert"></p></form></section>'
  $('#begin').onclick = go
  if (!reduced)
    gsap.from('.intro>*', {
      y: 46,
      clipPath: 'inset(0 0 100% 0)',
      duration: 1.18,
      stagger: 0.23,
      ease: 'power3.out',
    })
  $('form').onsubmit = async (e) => {
    e.preventDefault()
    const btn = $('#find')
    if (btn.disabled) return
    btn.disabled = true
    try {
      const result = shared ? await api('shared',{name:$('input').value,browser:guestId()}) : await api('open', {
        name: ask ? $('input').value : '',
        pin: $('#pin')?.value,
        token,
      })
      if (result.waiting) return reset()
      if(result.taken){
        const field=$('input')
        field.focus()
        field.setSelectionRange(field.value.length,field.value.length)
        throw Error('ชื่อนี้มีคนใช้แล้ว ลองเติมเลขท้ายชื่อ เช่น '+field.value.trim().slice(0,36)+'2')
      }
      if(result.invalid)throw Error('กรอกชื่อเล่นที่มีตัวอักษรหรือตัวเลข ไม่เกิน 40 ตัวอักษรนะ')
      if (!result.letter)
        throw Error(
          'เหมือนว่าจดหมายฉบับนี้กำลังรอใครบางคนอยู่นะ ลองตรวจสอบชื่ออีกครั้งได้ไหม',
        )
      current = result.letter
      cache = readerCache(current.bookmark)
      const saved=cache.get()
      const resume=Number.isInteger(saved) && saved>0 && saved<current.scenes.length && current.storyMode!=='letter'
      cue('light')
      view.innerHTML =
        '<section class="found"><em>หนึ่งซองจากดวงดาว</em><h2>ถึง' +
        esc(current.displayName) +
        '</h2><svg viewBox="0 0 400 85"><path d="M5 63L82 15 153 58 243 26 315 46 390 6" fill="none" stroke="#ffe7c8"/>' +
        [
          [5, 63],
          [82, 15],
          [153, 58],
          [243, 26],
          [315, 46],
          [390, 6],
        ]
          .map(
            ([x, y]) =>
              '<circle cx="' + x + '" cy="' + y + '" r="4" fill="white"/>',
          )
          .join('') +
        '</svg>' +
        button('open', resume ? 'อ่านต่อ · ฉาก '+(saved+1) : 'เปิดจดหมาย') +
        (resume ? button('restart','เริ่มอ่านใหม่') : '') +
        button('close', 'ปิดจดหมาย') +
        '</section>'
      scrollTo(0, 0)
      if (!reduced)
        gsap.from('path', {
          strokeDasharray: 500,
          strokeDashoffset: 500,
          duration: 1.2,
        })
      if(resume) $('#restart').onclick=()=>{cache.set(0);index=0;playTrack();mode=current.storyMode;show()}
      $('#open').onclick = () => {
        index=resume?saved:0
        playTrack()
        mode = current.storyMode
        show()
      }
      $('#close').onclick = reset
    } catch (err) {
      btn.disabled = false
      $('[role=alert]').textContent = err.message
    }
  }
}
function figure(s) {
  return s.src
    ? '<figure><img src="' +
        esc(s.src) +
        '" alt="' +
        esc(s.alt) +
        '"><figcaption>' +
        esc(s.caption) +
        '</figcaption></figure>'
    : ''
}
function show() {
  if(!preview) cache.set(index)
  clearTimeout(timer)
  const d = current,
    s = d.scenes[index],
    k = Number(
      s.preset ?? d.preset ?? { arcade: 0, memory: 3, universe: 6 }[d.theme],
    ),
    long = mode === 'letter'
  const music=s.motif==='clubcode'?[0,2,4,3][index]:s.motif==='legend'&&index===3?3:k
  soundtrack(music??k)
  canvas.dataset.kind = k
  canvas.dataset.motif = s.motif || d.scenes[0]?.motif || ''
  canvas.dataset.versus = d.scenes[0].versus || ''
  canvas.dataset.signature = d.sender || sender
  main.dataset.tone = k
  stopMotion()
  travel = direct(canvas, k, index, d.scenes.length, long, false, reduced)
  canvas.dataset.end = 0
  $('header span').textContent = '23:59'
  cue(
    [
      'whoosh',
      'click',
      'flip',
      'light',
      'clock',
      'flip',
      'light',
      'whoosh',
      'year',
    ][k],
  )
  const photo = figure(s.src ? s : { src: d.cover })
  const content = long
    ? '<article><h2>ถึง' +
      esc(d.displayName) +
      '</h2>' +
      figure({ src: d.cover }) +
      d.scenes
        .map(
          (x) =>
            '<p style="text-align:' +
            (['left', 'right', 'center'].includes(x.align) ? x.align : 'left') +
            ';font-weight:' +
            (x.bold ? 700 : 400) +
            ';font-style:' +
            (x.italic ? 'italic' : 'normal') +
            '">' +
            emphasis(x.text, x.highlights) +
            '</p>' +
            figure(x),
        )
        .join('') +
      '<i>จาก ' +
      esc(d.sender || sender) +
      '</i><br>' +
      button('end', 'ข้ามปีด้วยกัน') +
      '</article>'
    : '<div class="story"><em>' +
      esc(s.title || names[k]) +
      '</em><p tabindex="0">' +
      emphasis(s.text, s.highlights) +
      '</p></div>'
  view.innerHTML =
    '<section class="read">' +
    (long ? '' : photo) +
    content +
    '<nav>' +
    ((!long && index) || (long && d.storyMode !== 'letter')
      ? button('back', '← ย้อนกลับ')
      : '') +
    (!long
      ? button(
          'next',
          index === d.scenes.length - 1
            ? d.scenes[0].finalButton || 'ข้ามปีด้วยกัน'
            : s.next ||
                (k === 0 ? ['เข้าเกม', 'อีกตาไหม', 'รับคำชวน'][index] : null) ||
                'ถัดไป',
        )
      : '') +
    button('close', 'ปิดจดหมาย') +
    '</nav></section>'
  scrollTo(0, 0)
  const scene = $('.read'),
    target = $('.story') || $('article')
  if (!long) target.dataset.index = String(index)
  scene.dataset.preset = k
  scene.dataset.side = long
    ? 'left'
    : ['left', 'right', 'center', 'left', 'right', 'center'][index % 6]
  if (!long) {
    const number = document.createElement('small')
    number.textContent =
      String(index + 1).padStart(2, '0') +
      '   /   ' +
      String(d.scenes.length).padStart(2, '0')
    target.prepend(number)
  }
  if (long && !reduced) {
    const take = canvas.take
    target.onscroll = () => {
      if (canvas.take !== take) return
      const range = target.scrollHeight - target.clientHeight
      if (range <= 0) return
      travel.kill()
      travel = gsap.to(take, {
        p: 0.16 + 0.84 * gsap.utils.clamp(0, 1, target.scrollTop / range),
        duration: 0.55,
        ease: 'power2.out',
      })
    }
  }
  if (s.background) scene.style.backgroundColor = s.background + '33'
  if (!reduced) {
    const nav = scene.querySelector('nav')
    gsap.from(nav.children, {
      y: 14,
      rotation: scene.dataset.side === 'right' ? 2 : -2,
      duration: 0.46,
      ease: 'back.out(1.6)',
      stagger: 0.055,
      clearProps: 'transform',
    })
    const poses = [
      { x: -90, rotation: -5 },
      { x: 90, skewX: -9 },
      { y: 80, rotation: 8, ease: 'steps(6)' },
      { y: 120 },
      { clipPath: 'inset(0 100% 0 0)' },
      { clipPath: 'circle(0% at 50% 100%)' },
      { letterSpacing: '.35em', filter: 'blur(8px)' },
      { rotationY: 85, transformOrigin: 'left' },
      { clipPath: 'inset(50% 0 50% 0)' },
    ]
    const tl = (sequence = gsap.timeline().from(target, {
      ...poses[
        s.transition === '' || s.transition == null
          ? (k + index * 5) % 9
          : Number(s.transition)
      ],
      duration: s.emotion === 'funny' ? 0.45 : 1.1,
      clearProps: 'all',
    }))
    if (!long && $('figure')) {
      const img = $('figure img')
      const action = [
        { clipPath: 'ellipse(0 0 at 0 70%)', x: -60 },
        { x: -50 },
        { rotation: 22, y: -130, ease: 'steps(7)' },
        { y: 260, rotation: 9 },
        { clipPath: 'polygon(0 0,0 0,0 100%,0 100%)' },
        { clipPath: 'circle(0% at 50% 85%)' },
        { rotation: -12 },
        { rotationY: 90 },
        { filter: 'blur(20px)', x: 190 },
      ]
      tl.from(
        img,
        { ...action[(k + index) % 9], duration: 1.6, clearProps: 'all' },
        0.1,
      )
    }
    tl.to({}, { duration: travel.duration() }, 0)
    target.onclick = () => {
      tl.progress(1)
      travel.progress(1)
      tilesMotion?.progress(1)
    }
    const skip = document.createElement('button')
    skip.className = 'skip'
    skip.textContent = 'ข้ามแอนิเมชัน'
    skip.onclick = () => {
      tl.progress(1)
      travel.progress(1)
      tilesMotion?.progress(1)
      canvas.dataset.start = performance.now() - 3100
      skip.remove()
    }
    scene.append(skip)
    tl.eventCallback('onComplete', () => skip.remove())
    if (!long)
      target.onkeydown = (e) => {
        if (e.key === 'Enter') tl.progress(1)
      }
  }
  if (!long) {
    const touch = $('.read')
    let start
    touch.ontouchstart = (e) => {
      start = e.touches.length === 1 && !e.target.closest('button,dialog,figure')
        ? {x:e.touches[0].clientX, y:e.touches[0].clientY, scroll:window.scrollY}
        : null
    }
    touch.ontouchcancel = () => { start = null }
    touch.ontouchend = (e) => {
      if (!start || e.touches.length) return
      const delta = e.changedTouches[0].clientX - start.x
      const dy = e.changedTouches[0].clientY - start.y
      if (Math.abs(delta) < 1.6 * Math.abs(dy) || Math.abs(window.scrollY-start.scroll)>8) return
      if (delta < -72 && index < d.scenes.length - 1) next()
      if (delta > 72 && index) {
        index--
        show()
      }
    }
  }
  if (!long && index===d.scenes.length-1 && canvas.dataset.motif==='sketch'){
    const colors=document.createElement('div')
    colors.style.cssText='display:flex;flex-wrap:wrap;justify-content:center;gap:14px;margin-block:16px'
    const caption=document.createElement('small')
    caption.setAttribute('aria-live','polite')
    const labels=['ฟ้า · ความสงบ','ชมพู · ความสุข','เหลือง · ความสดใส','เขียว · การเติบโต','ม่วง · ความฝัน']
    const select=i=>{
      canvas.dataset.paint=i
      caption.textContent=labels[i]
      Array.from(colors.children).forEach((b,j)=>{
        b.setAttribute('aria-pressed',String(i===j))
        b.style.outline=i===j?'2px solid white':'none'
      })
    }
    tones.forEach((tone,i)=>{
      const b=document.createElement('button')
      b.style.cssText='width:44px;height:44px;min-width:0;min-height:0;padding:0;border-radius:50%;background:'+tone
      b.setAttribute('aria-label',labels[i])
      b.onclick=e=>{e.stopPropagation();select(i)}
      colors.append(b)
    })
    target.append(colors,caption)
    select(+canvas.dataset.paint||0)
  }
  if (!long) controls({canvas,scene,target,s,last:index===d.scenes.length-1,next,reduced})
  if ($('#next')) $('#next').onclick = next
  if ($('#back'))
    $('#back').onclick = () => {
      if (!long) index--
      mode = 'cinematic'
      show()
    }
  if ($('#end')) $('#end').onclick = finish
  if (!long && k === 2 && $('figure img') && !reduced) {
    const photo = $('figure img'),
      tiles = document.createElement('div')
    tiles.className = 'pieces'
    for (let i = 0; i < 9; i++) {
      const tile = photo.cloneNode()
      tile.alt = ''
      const x = i % 3,
        y = Math.floor(i / 3)
      tile.style.clipPath =
        'inset(' +
        [y * 33.33, (2 - x) * 33.33, (2 - y) * 33.33, x * 33.33].join('% ') +
        '%)'
      tiles.append(tile)
    }
    photo.after(tiles)
    photo.style.visibility = 'hidden'
    tilesMotion = gsap.from(tiles.children, {
      x: (i) => ((i % 3) - 1) * 160,
      y: (i) => (Math.floor(i / 3) - 1) * 140,
      rotation: (i) => (i % 2 ? 30 : -25),
      ease: 'steps(7)',
      duration: 0.83,
      stagger: 0.08,
      onComplete: () => {
        tiles.remove()
        photo.style.visibility = ''
      },
    })
  }
  if (!long) {
    if ($('figure')) {
      const zoom = document.createElement('button')
      zoom.textContent = 'ดูรูป'
      zoom.className = 'scene-photo'
      zoom.setAttribute('aria-haspopup','dialog')
      zoom.onclick = (e) => {
        e.stopPropagation()
        const dialog = document.createElement('dialog')
        dialog.className = 'scene-viewer'
        dialog.setAttribute('aria-label','รูปประจำฉาก')
        const close = document.createElement('button')
        close.textContent = 'ปิดรูป'
        const image = new Image()
        image.src = scene.querySelector('figure img').src
        image.alt = scene.querySelector('figure img').alt
        const caption = scene.querySelector('figcaption').cloneNode(true)
        dialog.append(close,image,caption)
        scene.append(dialog)
        clearTimeout(timer)
        close.onclick = () => dialog.close()
        dialog.onclick = ev => { if (ev.target === dialog) dialog.close() }
        dialog.onclose = () => {
          dialog.remove()
          if (!scene.isConnected) return
          zoom.focus({preventScroll:true})
          if (s.auto && index < d.scenes.length-1 && !reduced)
            timer = setTimeout(next,Math.max(2,s.duration || 6)*1000)
        }
        dialog.showModal()
      }
      target.append(zoom)
      $('figure').onclick = zoom.onclick
    }
  }
  $('#close').onclick = reset
  if (!long && s.auto && index < d.scenes.length - 1 && !reduced)
    timer = setTimeout(next, Math.max(2, s.duration || 6) * 1000)
}
function finish() {
  if(!preview) cache.set(0)
  if (!preview && current.replyTicket)
    api('finish', { ticket: current.replyTicket }).catch(() => {})
  clearTimeout(timer)
  canvas.dataset.end = 1
  canvas.action={still:reduced,launch:canvas.action?.dy?[canvas.action.dx,canvas.action.dy]:null}
  stopMotion()
  const k = +canvas.dataset.kind
  travel = direct(canvas, k, index, current.scenes.length, false, true, reduced)
  $('header span').textContent = '00:00'
  soundtrack(canvas.dataset.motif==='clubcode'?2:k, true)
  cue('year', k)
  view.innerHTML =
    '<section class="finale"><em>Happy New Year ' +
    year +
    '</em><h2>ถึง' +
    esc(current.displayName) +
    '</h2><p>' +
    emphasis(current.endingMessage, current.endingHighlights) +
    '</p><p>จาก ' +
    esc(current.sender || sender) +
    '</p><nav>' +
    button('again', 'อ่านอีกครั้ง') +
    button('close', 'ปิดจดหมาย') +
    '</nav></section>'
  const final = $('.finale')
  const {closingLine,endingChoices} = current.scenes[0] || {}
  const {credits,postCredits,notifications,invite}=current.scenes[0]||{}
  const extras=[...(credits||[]).map(row=>row.join(' · ')),...(postCredits||[]),...(notifications||[]),invite].filter(Boolean)
  extras.forEach((text,i)=>{
    const row=document.createElement('p')
    row.style.whiteSpace='pre-line'
    row.textContent=text
    final.querySelector('nav').before(row)
    if(!reduced)row.animate([{transform:'translateY(24px)',opacity:0},{transform:'none',opacity:1}],{delay:i*300,duration:550,fill:'backwards'})
  })
  const {headline,achievement,danceButton}=current.scenes[0]||{}
  if(headline||achievement){
    const el=document.createElement('div')
    el.className='legend-stats'
    el.textContent=headline||achievement
    final.querySelector('h2').after(el)
  }
  if(danceButton){
    const dance=document.createElement('button')
    dance.textContent=danceButton
    dance.onclick=()=>{
      canvas.action.dance=((canvas.action.dance||0)+1+Math.floor(Math.random()*3))%4
      cue('click',2)
      if(!reduced)dance.animate([{transform:'rotate(-4deg)'},{transform:'rotate(4deg)'},{transform:'none'}],350)
    }
    final.querySelector('nav').before(dance)
  }
  if(closingLine){
    const note=document.createElement('p')
    note.textContent=closingLine
    final.querySelector('nav').before(note)
  }
  if(Array.isArray(endingChoices)){
    const choices=document.createElement('nav')
    const result=document.createElement('p')
    result.setAttribute('role','status')
    result.style.whiteSpace='pre-line'
    if(canvas.dataset.motif==='pickup')result.className='receipt'
    endingChoices.forEach((text,i)=>{
      const option=document.createElement('button')
      option.textContent=text
      option.onclick=()=>{
        if(canvas.dataset.motif==='evolution')canvas.action.at=performance.now()
        if(canvas.dataset.motif==="globe") canvas.dataset.spin=performance.now()
        result.textContent=current.scenes[0].choiceResponses?.[i] ?? (i?'บิดอีกแล้ววว 555 ไว้ตาหน้าก็ได้':'เข้าทีมแล้ว! คืนนี้เจอกันในเกมนะ')
        if(!reduced) result.animate(i?[{transform:'rotate(-5deg)'},{transform:'rotate(4deg)'},{transform:'none'}]:[{transform:'translateY(18px)',color:'#80ffff'},{transform:'none'}],450)
      }
      choices.append(option)
    })
    final.querySelector('nav').before(choices,result)
  }
  if(canvas.dataset.motif==='sketch'){
    const save=document.createElement('button')
    save.textContent='บันทึกภาพวาดของฉัน'
    save.onclick=()=>{
      const page=document.createElement('canvas')
      page.width=1080;page.height=1350
      const ctx=page.getContext('2d')
      ctx.fillStyle='#fff4de';ctx.fillRect(0,0,1080,1350)
      const shot=canvas.take
      const x=canvas.width*(innerWidth<=740 && innerHeight>=innerWidth?.5:shot.x)
      const y=canvas.height*(innerWidth<=740 && innerHeight>=innerWidth?.29:shot.y)
      const r=Math.min(canvas.width,canvas.height)*.38
      ctx.drawImage(canvas,x-r,y-r,r*2,r*2,50,50,980,980)
      ctx.fillStyle='#193556';ctx.textAlign='center';ctx.font='italic 58px serif'
      ctx.fillText('A Little Masterpiece',540,1135)
      ctx.font='34px sans-serif'
      ctx.fillText('Happy New Year '+year+'  ·  '+current.displayName,540,1230,950)
      page.toBlob(blob=>{
        if(!blob)return
        const a=document.createElement('a')
        a.href=URL.createObjectURL(blob);a.download='masterpiece-'+year+'.png';a.click()
        setTimeout(()=>URL.revokeObjectURL(a.href),30000)
      })
    }
    final.querySelector('nav').before(save)
  }
  window.scrollTo(0,0)
  view.scrollTop=0
  if (preview && current.sandbox) responses(final, 'sandbox')
  else if (!preview) responses(final, current.replyTicket, current.sent, cache)
  final.dataset.world = Math.floor(k / 3)
  $('#again').onclick = $('#close').onclick = reset
  if (!reduced) {
    const burst = document.createElement('div')
    burst.className = 'burst'
    burst.setAttribute('aria-hidden', 'true')
    burst.innerHTML = String(year)
      .split('')
      .map((n) => '<span>' + n + '</span>')
      .join('')
    const skip = document.createElement('button')
    skip.className = 'skip'
    skip.textContent = 'ข้ามแอนิเมชัน'
    final.append(burst, skip)
    const tl = (sequence = gsap.timeline({
      onComplete: () => {
        burst.remove()
        skip.remove()
      },
    }))
    const landing = [
      { xPercent: -200, rotation: -28, yPercent: 45 },
      { yPercent: -110, skewX: -30 },
      {
        rotation: (i) => (i % 2 ? 55 : -55),
        yPercent: (i) => (i % 2 ? 100 : -100),
        ease: 'steps(8)',
      },
      { yPercent: 94, rotation: (i) => 9 * Math.sin(i * 4) },
      { clipPath: 'inset(0 100% 0 0)', filter: 'brightness(4)' },
      { rotationX: -95, transformOrigin: 'bottom' },
      { xPercent: (i) => (i < 2 ? -120 : 120), filter: 'blur(12px)' },
      { rotationY: 90, transformOrigin: 'left' },
      { filter: 'blur(24px)', rotation: 24, yPercent: -30 },
    ][k]
    tl.from(
      burst.children,
      {
        ease: k < 3 ? 'back.out' : 'power3.out',
        ...landing,
        stagger: 0.09,
        duration: 0.78,
      },
      0.18,
    )
      .fromTo(
        burst,
        { scale: 2.6 },
        { scale: 0.85, duration: 1.65, ease: 'expo.out' },
        0.16,
      )
      .to(
        burst,
        { textShadow: '0 0 55px #fff,0 0 100px #ffad71', duration: 0.38 },
        1.38,
      )
      .to(
        burst,
        {
          scale: 0.2,
          y: '-16vh',
          opacity: 0,
          duration: 0.85,
          ease: 'power3.inOut',
        },
        1.8,
      )
      .from(
        final.querySelectorAll('em,h2,p,nav,.responses'),
        {
          y: 32,
          clipPath: 'inset(0 0 100% 0)',
          duration: 0.83,
          stagger: 0.16,
          ease: 'power3.out',
          clearProps: 'all',
        },
        2.2,
      )
    skip.onclick = () => {
      travel.progress(1)
      tl.progress(1)
    }
  }
}
if (preview)
  window.onmessage = (e) => {
    if (e.origin !== location.origin || e.source !== parent || !e.data.letter)
      return
    $('header span').textContent = '23:59'
    current = e.data.letter
    index = e.data.index || 0
    mode = e.data.mode || current.storyMode
    if (e.data.live) {
      const scene = current.scenes[index]
      const existing = e.data.end
        ? $('.finale p')
        : mode === 'letter'
          ? document.querySelectorAll('article>p')[index]
          : $('.story p')
      if (
        existing &&
        (e.data.end ||
          mode === 'letter' ||
          $('.story')?.dataset.index === String(index))
      ) {
        existing.innerHTML = e.data.end
          ? emphasis(current.endingMessage, current.endingHighlights)
          : emphasis(scene.text, scene.highlights)
        if (mode === 'letter' && !e.data.end) revealParagraph(existing)
        if (e.data.end) $('header span').textContent = '00:00'
        return
      }
    }
    show()
    if (e.data.end) finish()
    if (e.data.live) {
      $('.skip')?.click()
      if (mode === 'letter' && !e.data.end)
        revealParagraph(document.querySelectorAll('article>p')[index])
    }
  }
else home()
if (preview) parent.postMessage({ previewReady: true }, location.origin)

function revealParagraph(p) {
  if (!p) return
  const article = p.closest('article')
  const delta =
    p.getBoundingClientRect().top - article.getBoundingClientRect().top
  if (delta < 0 || delta + p.offsetHeight > article.clientHeight)
    article.scrollTop += delta - 20
}

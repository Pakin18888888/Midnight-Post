import { T, group, mesh, print, release } from './studio.js'
import { films } from '../animations/presets.js'
import { gsap } from 'gsap'
import { cue } from '../animations/score.js'
export function show(row, reduced) {
  const dialog = document.createElement('dialog')
  dialog.className = 'reel'
  dialog.innerHTML =
    '<button id="filmClose">กลับไปอ่าน ×</button><canvas></canvas><div><button id="filmPrev" aria-label="ภาพก่อนหน้า">←</button><button id="filmZoom">ดูภาพเต็ม ↗</button><button id="filmNext" aria-label="ภาพถัดไป">→</button></div><p></p>'
  document.body.append(dialog)
  dialog.showModal()
  const canvas = dialog.querySelector('canvas'),
    sources = row.images.length ? row.images : Object.values(films)
  const scene = new T.Scene(),
    cam = new T.PerspectiveCamera(38, 1, 0.01, 30),
    reel = group(scene)
  const fullImage = document.createElement('img')
  fullImage.alt = 'ภาพความทรงจำ'
  dialog.prepend(fullImage)
  fullImage.style.cssText =
    'position:absolute;inset:0;width:100%;height:100%;object-fit:contain;pointer-events:none'
  const gl = canvas.getContext('webgl2', { alpha: true, antialias: true })
  const renderer = gl
    ? new T.WebGLRenderer({ canvas, context: gl, alpha: true })
    : null
  const count = sources.length
  let current = 0,
    zoom = false,
    closed = false,
    start = 0,
    base = 0
  const state = { offset: 0, z: 7.7, tilt: -0.33 }
  const strip = []
  function fit() {
    const w = canvas.clientWidth,
      h = canvas.clientHeight
    cam.aspect = w / h
    cam.updateProjectionMatrix()
    renderer?.setPixelRatio(Math.min(devicePixelRatio, 1.4))
    renderer?.setSize(w, h, false)
    draw()
  }
  function draw() {
    if (!renderer || closed) return
    cam.position.z = state.z
    reel.rotation.z = state.tilt
    strip.forEach(({ geo, mat }, i) => {
      const a = geo.attributes.position,
        uv = geo.attributes.uv,
        off = i - state.offset
      mat.color.setScalar(1 / (1 + Math.abs(off) * 0.66))
      for (let j = 0; j < a.count; j++) {
        const x = (off + uv.getX(j) - 0.5) * 3.36
        a.setXYZ(
          j,
          x,
          (uv.getY(j) - 0.5) * 2.56 + 0.28 * Math.sin(x * 0.82),
          -0.092 * x * x + 0.15 * Math.sin(x),
        )
      }
      a.needsUpdate = true
    })
    renderer.render(scene, cam)
  }
  if (renderer)
    for (let i = 0; i < count; i++) {
      const geo = new T.PlaneGeometry(3.36, 2.56, 28, 1)
      const mat = print(960, 720, (c, w, h) => {
        const grad = c.createLinearGradient(0, 0, w, h)
        grad.addColorStop(0, '#f89d49')
        grad.addColorStop(0.54, '#591927')
        grad.addColorStop(1, '#d8832d')
        c.fillStyle = grad
        c.fillRect(0, 0, w, h)
        for (let j = 0; j < 14; j++)
          for (let y of [16, 659]) c.clearRect(14 + j * 68, y, 34, 44)
        c.fillStyle = '#ffda86'
        c.font = '18px monospace'
        c.fillText('MP   /   ' + (i + 1), 30, 84)
      })
      mat.alphaTest = 0.4
      const panel = mesh(reel, geo, mat)
      panel.frustumCulled = false
      strip.push({ geo, mat })
      const im = new Image()
      im.crossOrigin = 'anonymous'
      im.onload = () => {
        if (closed) return
        const c = mat.map.image.getContext('2d'),
          r = Math.max(892 / im.width, 534 / im.height)
        c.save()
        c.beginPath()
        c.rect(34, 93, 892, 534)
        c.clip()
        c.drawImage(
          im,
          480 - (im.width * r) / 2,
          360 - (im.height * r) / 2,
          im.width * r,
          im.height * r,
        )
        c.fillStyle = '#ee802620'
        c.fillRect(0, 0, 960, 720)
        c.restore()
        mat.map.needsUpdate = true
        draw()
      }
      im.src = sources[i]
    }
  const $ = (s) => dialog.querySelector(s)
  function pick(i, full = false) {
    current = (i + count) % count
    zoom = full
    cue('projector')
    $('p').textContent =
      current +
      1 +
      ' / ' +
      count +
      '   ·   ' +
      (row.imageCaptions?.[current] || row.letter[current % row.letter.length])
    $('#filmZoom').textContent = zoom ? 'กลับสู่ฟิล์ม' : 'ดูภาพเต็ม ↗'
    canvas.style.backgroundImage =
      'url(' + JSON.stringify(sources[current]) + ')'
    fullImage.src = sources[current]
    fullImage.hidden = !zoom
    canvas.style.transition = reduced
      ? 'none'
      : 'opacity .35s ' + (zoom ? '.49s' : '0s')
    canvas.style.opacity = zoom ? 0 : 1
    dialog.classList.toggle('full', zoom)
    gsap.to(state, {
      offset: current,
      z: full ? 1.12 : Math.max(4.4, 3.7 / cam.aspect),
      tilt: full ? 0 : -0.27,
      duration: reduced ? 0 : 0.86,
      ease: 'power3.inOut',
      overwrite: true,
      onUpdate: draw,
    })
  }
  canvas.onpointerdown = (e) => {
    gsap.killTweensOf(state)
    start = e.clientX
    base = state.offset
    canvas.setPointerCapture(e.pointerId)
  }
  canvas.onpointermove = (e) => {
    if (canvas.hasPointerCapture(e.pointerId) && !zoom) {
      state.offset = base + (start - e.clientX) / (canvas.clientWidth * 0.48)
      draw()
    }
  }
  canvas.onpointerup = (e) => {
    const dx = start - e.clientX
    if (Math.abs(dx) > 25)
      pick(
        Math.round(base) +
          Math.sign(dx) *
            Math.max(1, Math.round(Math.abs(dx) / (canvas.clientWidth * 0.48))),
      )
    else pick(current, !zoom)
  }
  $('#filmPrev').onclick = () => pick(current - 1)
  $('#filmNext').onclick = () => pick(current + 1)
  $('#filmZoom').onclick = () => pick(current, !zoom)
  $('#filmClose').onclick = () => dialog.close()
  dialog.onclose = () => {
    closed = true
    gsap.killTweensOf(state)
    release(reel)
    renderer?.dispose()
    renderer?.forceContextLoss()
    removeEventListener('resize', fit)
    dialog.remove()
  }
  addEventListener('resize', fit)
  fit()
  pick(0)
}

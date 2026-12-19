import { opening, bridge } from './animations/cinema.js'
import { cue } from './animations/score.js'
export function begin(done) {
  return renderer ? opening(scene, cam, mail, done) : null
}
export function focus(on) {
  if (!reduced && body.dataset.phase === 'home')
    gsap.to(cam.position, {
      x: on ? 0.24 : 0,
      z: on ? 6.5 : 7,
      duration: 0.54,
      overwrite: true,
    })
}
export function mood(data, row) {
  if (!live || reduced) return
  const p = resolve(row),
    kind = data?.camera || row.cameraStyle
  const node = renderer.domElement
  gsap.killTweensOf(root.position)
  root.position.z = 0
  if (kind === 'still' || !p.intensity) return
  const emotion = data?.emotion || row.typographyStyle
  const d =
    kind === 'close-up'
      ? 1.06
      : kind === 'slow-dolly'
        ? 0.36
        : ({
            funny: 0.26,
            nostalgic: 0.34,
            emotional: 0.82,
            romantic: 0.54,
            grateful: 0.39,
            hopeful: 0.63,
            finalWish: -0.4,
          }[emotion] ?? 0.58)
  gsap.fromTo(
    root.position,
    { z: 0 },
    {
      z: d * p.intensity,
      duration: kind === 'slow-dolly' ? 1.9 : 0.85,
      yoyo: true,
      repeat: 1,
      overwrite: true,
      ease: 'sine.inOut',
    },
  )
  if (data?.transition === 'window-reflection' || data?.emotion === 'romantic')
    node.animate([{ filter: 'blur(4px)' }, { filter: 'none' }], {
      duration: 920,
    })
  if (data?.transition === 'light-sweep')
    node.animate(
      [
        { filter: 'brightness(1)' },
        { filter: 'brightness(1.7)' },
        { filter: 'brightness(1)' },
      ],
      { duration: 780 },
    )
}
import { T, group, release, plane, caption } from './components/studio.js'
import { GLTFLoader } from 'three/addons/loaders/GLTFLoader.js'
import { batchDetails } from './fragments/batch.js'
import { gsap } from 'gsap'
import { year } from './config.js'
import { films, resolve } from './animations/presets.js'
const stage = document.querySelector('#stage'),
  still = document.querySelector('#still'),
  body = document.body
export const reduced = matchMedia('(prefers-reduced-motion:reduce)').matches
const load = {
  arcade: () => import('./themes/pieces.js'),
  memory: () => import('./themes/chapter.js'),
  universe: () => import('./themes/express.js'),
}
const scene = new T.Scene(),
  cam = new T.PerspectiveCamera(36, 1, 0.01, 80),
  home = group(scene),
  loader = new GLTFLoader()
let renderer,
  mail,
  courier,
  label,
  original,
  live,
  root,
  serial = 0,
  playing,
  fast = false,
  index = 0,
  scope,
  low = (navigator.hardwareConcurrency || 8) < 5
const key = new T.DirectionalLight(0xfff6e5, 2.2),
  fill = new T.HemisphereLight(0xe6efff, 0xaebfd9, 1.7)
key.position.set(-4, 6, 5)
scene.add(key, fill)
cam.position.z = 7
function size() {
  if (!renderer) return
  const w = stage.clientWidth,
    h = stage.clientHeight
  if (!w || !h) return
  body.dataset.quality = low ? 'low' : innerWidth < 900 ? 'medium' : 'high'
  renderer.setPixelRatio(
    low ? 0.9 : Math.min(devicePixelRatio, innerWidth < 900 ? 1.25 : 1.6),
  )
  renderer.setSize(w, h, false)
  cam.aspect = w / h
  cam.zoom = Math.min(1, w / h / 1.22)
  cam.updateProjectionMatrix()
}
function fallback(url = '/envelope.png') {
  still.style.backgroundImage = 'url("' + url.replace(/["\\\n]/g, '') + '")'
  body.dataset.quality = 'fallback'
}
function aim() {
  cam.position.set(0, 0, 7)
  cam.rotation.set(0, 0, 0)
}
function play(tl) {
  playing = tl
  tl.timeScale(scope?.speed || 1)
  if (fast || reduced) {
    tl.progress(1)
    return Promise.resolve()
  }
  return new Promise((done) => {
    tl.eventCallback('onComplete', done)
    tl.play()
  })
}
export function skip() {
  fast = true
  playing?.progress(1)
}
export function stop() {
  serial++
  skip()
  playing?.kill()
  playing = null
  fast = false
  if (root) gsap.killTweensOf(root.position)
  release(root)
  root = null
  live = null
  scope = null
  index = 0
  aim()
  if (!renderer) return fallback()
  still.style.backgroundImage = ''
  home.visible = true
  if (!mail) return
  for (const [o, prop, value] of original) {
    gsap.killTweensOf(o)
    o[prop] = value
  }
  release(label)
  label = null
  courier.visible = false
  mail.scale.setScalar(13)
  mail.position.set(-0.15, -0.92, 0)
  mail.rotation.set(0.05, -0.17, -0.15)
  gsap.killTweensOf(mail.position)
  gsap.killTweensOf(mail.scale)
}
async function asset(name, progress) {
  const model = (await loader.loadAsync('/models/' + name + '.glb', progress))
    .scene
  batchDetails(model)
  const outer = group(home)
  outer.add(model)
  model.position.y = -0.06
  return outer
}
export async function init() {
  try {
    const canvas = document.createElement('canvas')
    const context = canvas.getContext('webgl2', {
      alpha: true,
      antialias: !low,
    })
    if (!context) return fallback()
    renderer = new T.WebGLRenderer({ canvas, context, alpha: true })
    canvas.className = 'model'
    stage.append(canvas)
    size()
    new ResizeObserver(size).observe(stage)
    canvas.addEventListener('webglcontextlost', () => {
      canvas.remove()
      renderer.dispose()
      renderer = null
      fallback(films[body.dataset.theme])
    })
    const bytes = [0, 0],
      bar = document.querySelector('progress'),
      pct = document.querySelector('output')
    const report = (i) => (e) => {
      bytes[i] = e.loaded
      bar.value = (bytes[0] + bytes[1]) / 465484
      pct.textContent = Math.floor(bar.value * 100) + '%'
    }
    ;[mail, courier] = await Promise.all([
      asset('envelope', report(0)),
      asset('star-courier', report(1)),
    ])
    original = [
      ['WaxSeal', 'position', 'x'],
      ['WaxSeal', 'position', 'z'],
      ['FlapHinge', 'rotation', 'x'],
      ['Letter', 'position', 'y'],
    ].map(([n, k, v]) => {
      const o = mail.getObjectByName(n)[k]
      return [o, v, o[v]]
    })
    courier.scale.setScalar(10)
    courier.position.set(1.06, 0.88, 0.48)
    stop()
    let last = 0,
      frames = 0,
      start = 0
    function draw(now) {
      if (!renderer) return
      requestAnimationFrame(draw)
      const period = 1000 / (low ? 30 : 60)
      if (document.hidden || now - last < period - 0.15) return
      last = now - ((now - last + 0.15) % period) + 0.15
      if (frames === 24) start = now
      if (frames === 70 && now - start > 1850 && !low) {
        low = true
        size()
      }
      const t = reduced ? 0 : now * 0.001
      if (home.visible) {
        mail.children[0].position.y = -0.06 + 0.003 * Math.sin(t * 1.12)
        mail.rotation.y = -0.17 + 0.077 * Math.sin(t * 0.84)
        if (courier.visible) {
          courier.rotation.z = -0.18 + 0.09 * Math.cos(t * 2)
          courier.getObjectByName('Hand_R').rotation.z = 0.54 * Math.sin(t * 5)
        }
      }
      live?.update?.(t)
      renderer.render(scene, cam)
      frames++
      stage.dataset.frames = frames
      if (frames % 10 === 0)
        stage.dataset.stats = JSON.stringify({
          frames,
          calls: renderer.info.render.calls,
          ...renderer.info.memory,
        })
    }
    draw(performance.now())
  } catch (e) {
    console.warn('ภาพสำรอง', e)
    renderer?.domElement.remove()
    renderer = null
    fallback()
  }
}
export function intro(replay = false) {
  if (!renderer || !mail || reduced) return
  gsap.fromTo(
    mail.position,
    { x: replay ? 2 : -0.3, y: replay ? -0.25 : -2.9, z: -2 },
    {
      x: -0.15,
      y: -0.92,
      z: 0,
      duration: replay ? 0.62 : 1.4,
      delay: replay ? 0 : 0.56,
      ease: 'power3.out',
      overwrite: true,
    },
  )
}
export function address(row) {
  if (!renderer || !mail) return
  scope = resolve(row)
  const dt = reduced ? 0 : 0.78 / scope.speed
  gsap.killTweensOf(mail.position)
  gsap.to(cam.position, { x: 0, z: 7, duration: dt, overwrite: true })
  gsap.fromTo(
    mail.rotation,
    { z: -0.75 },
    { z: -0.08, duration: dt, ease: 'back.out(1.7)' },
  )
  const wax = mail.getObjectByName('WaxSeal')
  gsap.fromTo(
    wax.position,
    { z: 0.19 },
    {
      z: 0.0069,
      duration: dt * 0.51,
      delay: dt * 0.52,
      ease: 'power3.in',
      onComplete: () => cue('stamp'),
    },
  )
  gsap.to(mail.position, { x: 0, y: -0.16, z: 0, duration: dt })
  gsap.to(mail.scale, { x: 19, y: 19, z: 19, duration: dt })
  gsap.killTweensOf(courier.position)
  courier.visible = true
  gsap.fromTo(
    courier.position,
    { x: scope.intro === 1 ? -3 : 1.7, y: scope.intro === 2 ? -2 : 2.3 },
    { x: 1.18, y: 1, z: 0.55, duration: dt },
  )
  const mat = caption(
    'ถึง' + row.displayName,
    '#342635',
    '80px "Noto Serif Thai"',
  )
  label = plane(mail.children[0], 0.12, 0.023, mat, 0, 0.027, 0.004)
  mat.map.center.x = 0
  gsap.fromTo(mat.map.repeat, { x: 0 }, { x: 1, duration: dt })
  gsap.fromTo(label.scale, { x: 0 }, { x: 1, duration: dt })
  gsap.fromTo(label.position, { x: -0.06 }, { x: 0, duration: dt })
}
export async function reveal(row) {
  const id = ++serial
  fast = false
  scope = resolve(row)
  const film = films[row.theme]
  if (!renderer) {
    fallback(film)
    return
  }
  const texture = new T.TextureLoader()
  const module = load[row.theme]()
  const source = texture
    .loadAsync(row.images?.[0] || film)
    .catch(() => texture.loadAsync(film))
    .catch(() => null)
  const part = (n) => mail.getObjectByName(n)
  const tl = gsap.timeline({ paused: true })
  gsap.killTweensOf(part('WaxSeal').position)
  gsap.killTweensOf(cam.position)
  gsap.killTweensOf(courier.position)
  tl.to(courier.position, { y: 3.8, x: 2, duration: 0.39 }, 0)
    .to(part('WaxSeal').position, { z: 0.05, x: 0.15, duration: 0.31 }, 0)
    .to(
      part('FlapHinge').rotation,
      { x: 3.08, duration: 0.46, ease: 'power2.inOut' },
      0.23,
    )
    .to(part('Letter').position, { y: 0.145, duration: 0.42 }, 0.56)
  const sheet = bridge(
    tl,
    scene,
    cam,
    row.transitionStyle === 'tunnel' ? 'universe' : row.theme,
  )
  await play(tl)
  release(sheet)
  const [m, map] = await Promise.all([module, source])
  if (id !== serial) {
    map?.dispose()
    return
  }
  if (!map) {
    home.visible = false
    fallback(film)
    body.dataset.theme = row.theme
    return
  }
  aim()
  home.visible = false
  root = group(scene)
  body.dataset.theme = row.theme
  body.dataset.phase = 'journey'
  live = m.create({
    root,
    image: map.image,
    settings: scope,
    year,
    cam,
    row,
    low,
  })
  map.dispose()
  const path = gsap.timeline({ paused: true })
  live.enter(path)
  cue(
    row.theme === 'memory'
      ? 'flip'
      : row.theme === 'arcade'
        ? 'whoosh'
        : scope.motion === 1
          ? 'clock'
          : 'train',
  )
  await play(path)
  fast = false
}
export function turn(n) {
  if (!live) return
  playing?.progress(1)
  playing?.kill()
  const tl = gsap.timeline({ paused: true })
  cue(
    body.dataset.theme === 'memory'
      ? 'flip'
      : body.dataset.theme === 'arcade'
        ? 'click'
        : 'train',
  )
  live.turn(tl, n ?? ++index)
  play(tl)
}
export async function finish() {
  if (!live) return
  fast = false
  playing?.progress(1)
  const tl = gsap.timeline({ paused: true })
  gsap.killTweensOf(root.position)
  root.position.z = 0
  live.finish(tl)
  await play(tl)
  fast = false
}
document.addEventListener('visibilitychange', () =>
  document.hidden ? gsap.globalTimeline.pause() : gsap.globalTimeline.resume(),
)

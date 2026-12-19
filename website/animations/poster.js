import { gsap } from 'gsap'
import { seeded } from '../components/studio.js'
const canvas = document.querySelector('#light'),
  c = canvas.getContext('2d'),
  random = seeded(29)
const state = { travel: 0, flash: 0 }
const motes = Array.from({ length: 850 }, () => [
  random(),
  random(),
  random(),
  random(),
])
function star() {
  const w = innerWidth,
    h = innerHeight,
    dpr = Math.min(devicePixelRatio, 1.5)
  canvas.width = w * dpr
  canvas.height = h * dpr
  c.scale(dpr, dpr)
  const mobile = w < 760
  const r = Math.min(
      w * (mobile ? 0.153 : 0.104),
      h * (mobile ? 0.092 : 0.155),
    ),
    x = w * (mobile ? 0.73 : 0.737),
    y = h * (mobile ? 0.26 : 0.34)
  c.translate(x, y)
  c.rotate(-0.19)
  const glow = (radius, color) => {
    const g = c.createRadialGradient(0, 0, 0, 0, 0, radius)
    g.addColorStop(0, color)
    g.addColorStop(1, '#18487900')
    c.fillStyle = g
    c.fillRect(-radius, -radius, radius * 2, radius * 2)
  }
  glow(r * 3.2, '#24609dba')
  glow(r * 1.73, '#66bcffda')
  for (const [u, v, a, b] of motes) {
    const t = u * u * 3.25,
      xx = (t - 0.13) * r,
      yy = (v + a - 1) * r * (0.52 + 0.48 * t) + Math.sin(t * 1.5) * r * 0.18
    c.fillStyle = 'rgba(181,228,255,' + (0.08 + 0.8 * b * b) + ')'
    c.beginPath()
    c.arc(xx, yy, 0.2 + b * b * (mobile ? 1.2 : 1.9), 0, Math.PI * 2)
    c.fill()
  }
  c.rotate(0.38)
  c.beginPath()
  for (let i = 0; i < 10; i++) {
    const angle = (i * Math.PI) / 5,
      radius = i % 2 ? r * 0.49 : r
    c.lineTo(Math.sin(angle) * radius, -Math.cos(angle) * radius)
  }
  c.closePath()
  c.lineJoin = 'round'
  c.fillStyle = '#f8feff'
  c.strokeStyle = '#d5f8ff'
  c.lineWidth = r * 0.06
  for (const s of [0.6, 0.25, 0.09]) {
    c.shadowColor = '#74dcff'
    c.shadowBlur = s * r * dpr
    c.fill()
    c.stroke()
  }
  c.shadowBlur = 0
  c.filter = 'blur(2px)'
  c.fill()
}
star()
addEventListener('resize', star)
const noise = document.createElement('canvas')
noise.width = noise.height = 174
const nc = noise.getContext('2d'),
  im = nc.createImageData(174, 174)
for (let i = 0; i < im.data.length; i += 4) {
  im.data[i] = im.data[i + 1] = im.data[i + 2] = random() * 255
  im.data[i + 3] = 255
}
nc.putImageData(im, 0, 0)
document.querySelector('#grain').style.backgroundImage =
  'url(' + noise.toDataURL() + ')'
export function kinetic(replay, done) {
  const t = gsap.timeline({ onComplete: done })
  t.fromTo(
    canvas,
    {
      xPercent: replay ? -28 : 0,
      yPercent: replay ? 5 : 0,
      scale: replay ? 1 : 0.17,
    },
    {
      xPercent: 0,
      yPercent: 0,
      scale: 1,
      duration: replay ? 0.68 : 1.45,
      ease: 'expo.out',
    },
    0,
  )
    .fromTo(
      '.word b',
      { yPercent: replay ? -105 : 105, rotation: replay ? -4 : 6 },
      {
        yPercent: 0,
        rotation: 0,
        stagger: 0.16,
        duration: 0.89,
        ease: 'power4.out',
      },
      0.18,
    )
    .fromTo(
      '.homecopy',
      { clipPath: 'inset(0 100% 0 0)' },
      { clipPath: 'inset(0 0% 0 0)', duration: 0.71 },
      0.83,
    )
    .fromTo(
      '.sweep',
      { xPercent: -110, opacity: 1 },
      { xPercent: 160, duration: 1.1 },
      0.46,
    )
  return t
}
export function textReveal(node, style, reduced, speed) {
  if (reduced) return
  const from = [
    { clipPath: 'inset(0 100% 0 0)' },
    { y: 22, clipPath: 'inset(0 0 100% 0)' },
    { x: -14, filter: 'blur(5px)', opacity: 0.25 },
  ][style]
  gsap.from(node, {
    ...from,
    duration: 0.67 / speed,
    ease: ['steps(14)', 'power3.out', 'sine.out'][style],
    clearProps: 'transform,filter,clipPath,opacity',
  })
}

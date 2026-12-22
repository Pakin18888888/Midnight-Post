import { year } from './config.js'
const reduce = () => matchMedia('(prefers-reduced-motion: reduce)').matches
export function countdown(root, t) {
  const moon = root.querySelector('svg')
  if (!moon) return
  if (!reduce())
    moon.style.transform =
      t <= 3 ? 'scale(' + (1.15 + (3 - t) * 0.1) + ')' : 'none'
  moon.style.transition = 'transform 900ms,filter 900ms'
  if (t <= 5)
    moon.style.setProperty(
      'filter',
      'brightness(1.3) drop-shadow(0 0 52px #ffb692)',
      'important',
    )
  const count = root.querySelector('.digits')
  root.classList.toggle('lastSeconds', t <= 10)
  let num = root.querySelector('.beatNumber')
  if (!num) {
    num = document.createElement('div')
    num.className = 'beatNumber'
    count.after(num)
  }
  num.hidden = t > 10
  if (t <= 10 && num.dataset.n !== String(t)) {
    num.dataset.n = t
    num.textContent = t || '✦'
    if (!reduce())
      num.animate(
        [
          { transform: 'scale(1.65)', filter: 'blur(4px)' },
          { transform: 'scale(1)', filter: 'none' },
        ],
        { duration: 750, easing: 'cubic-bezier(.2,.75,.25,1)' },
      )
  }
  const audio = document.querySelector('body>audio')
  if (audio)
    try {
      audio.volume = Math.min(1, t / 10)
    } catch {}
}
export async function celebrate(host, short = false) {
  const box = document.createElement('div')
  box.className = 'newDawn'
  box.innerHTML = `<canvas aria-hidden="true"></canvas><div><em>Happy New Year</em><strong>${year}</strong><svg viewBox="0 0 220 145" fill="none"><rect x="10" y="10" width="200" height="125" rx="9" fill="#ffedda"/><path d="M12 129L108 55L208 129M12 14L110 88L208 14" stroke="#c59792" stroke-width="2"/><circle cx="110" cy="83" r="20" fill="#ae4d62"/><path d="M110 69L114 80L125 83L114 87L110 98L106 87L95 83L106 80Z" fill="#ffdf96"/></svg><p>ในที่สุดเราก็เดินทางมาถึงปีใหม่ด้วยกันแล้วนะ<br>คินมีอะไรอยากบอกคุณอยู่พอดีเลย</p></div><button>ข้ามแอนิเมชัน</button>`
  host.append(box)
  const c = box.querySelector('canvas'),
    ctx = c.getContext('2d')
  const duration = reduce() ? 1200 : short ? 2900 : 5800
  const ratio = Math.min(1.5, devicePixelRatio)
  const w = (c.width = innerWidth * ratio),
    h = (c.height = innerHeight * ratio)
  const start = performance.now()
  const rays = Array.from({ length: innerWidth < 550 ? 130 : 270 }, (_, i) => [
    i * 2.4,
    Math.random() * 0.85 + 0.2,
    Math.random() * 0.35,
  ])
  let frame
  function paint(time) {
    const p = (time - start) / duration
    ctx.clearRect(0, 0, w, h)
    ctx.lineWidth = ratio * 1.7
    for (const [a, r, d] of rays) {
      const t = Math.min(1, Math.max(0, (p - d) * 2)),
        rad = r * Math.max(w, h) * 0.82
      const point = (x) => [
        w / 2 + Math.cos(a) * rad * x,
        h * 0.39 + Math.sin(a) * rad * x + 70 * t * t,
      ]
      ctx.globalAlpha = 1 - t
      ctx.strokeStyle = d < 0.12 ? '#fff7c4' : d < 0.22 ? '#ffa4c5' : '#b9e8ff'
      ctx.beginPath()
      ctx.moveTo(...point(1 - (1 - t) ** 3))
      ctx.lineTo(...point(1 - (1 - t) ** 3 - 0.075 * (1 - t)))
      ctx.stroke()
    }
    if (p < 1) frame = requestAnimationFrame(paint)
  }
  if (!reduce()) {
    frame = requestAnimationFrame(paint)
    const tween = (sel, frames, delay, len) =>
      box
        .querySelector(sel)
        .animate(frames, {
          delay: delay * duration,
          duration: len * duration,
          easing: 'cubic-bezier(.14,.8,.25,1)',
          fill: 'both',
        })
    tween(
      'strong',
      [
        { transform: 'scale(3.1)', filter: 'blur(12px)' },
        { transform: 'scale(1)', filter: 'none' },
      ],
      0,
      0.42,
    )
    tween(
      'em',
      [{ clipPath: 'inset(0 50%)' }, { clipPath: 'inset(0)' }],
      0.12,
      0.3,
    )
    tween(
      'svg',
      [
        { transform: 'translate(-80vw,40vh) rotate(-35deg)' },
        { transform: 'translate(0) rotate(5deg)', offset: 0.78 },
        { transform: 'none' },
      ],
      0.28,
      0.4,
    )
    tween(
      'p',
      [
        { opacity: 0, transform: 'translateY(18px)' },
        { opacity: 1, transform: 'none' },
      ],
      0.48,
      0.21,
    )
  }
  await new Promise((resolve) => {
    const id = setTimeout(resolve, duration)
    box.querySelector('button').onclick = () => {
      clearTimeout(id)
      resolve()
    }
  })
  cancelAnimationFrame(frame)
  box.remove()
}

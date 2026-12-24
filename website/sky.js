import { skies, tones } from './vignettes.js'
import { cast } from './story-motion.js'
export const names = [
  'Player Two',
  'After Class',
  'One More Shot',
  'Floating Memories',
  'The Lighthouse',
  'Garden of Yesterday',
  'Two Little Planets',
  'The Door Between Us',
  'Until Morning',
]
const palettes = [
  ['#041432', '#104a98', '#61d5ff', '#132c64'],
  ['#241537', '#954837', '#ffc26c', '#522534'],
  ['#052632', '#126455', '#b3e277', '#125954'],
  ['#072338', '#267674', '#f5dbaa', '#224858'],
  ['#112147', '#486eb0', '#eda770', '#26284d'],
  ['#19332f', '#548159', '#fada93', '#23443c'],
  ['#160e39', '#503581', '#ed91ba', '#311741'],
  ['#261334', '#934863', '#ffbb84', '#492044'],
  ['#0c102b', '#353164', '#df7990', '#331840'],
]
export function sky(canvas) {
  const c = canvas.getContext('2d'),
    reduce = matchMedia('(prefers-reduced-motion: reduce)').matches
  let frame,
    last = 0,
    seed = 19
  const rnd = () => (seed = (seed * 16807) % 2147483647) / 2147483647
  const stars = Array.from({ length: 138 }, () => [rnd(), rnd(), rnd()])
  const mountains = Array.from({ length: 5 }, () =>
    Array.from({ length: 29 }, () => rnd()),
  )
  const { sin, cos, PI } = Math
  function path(d, fill, stroke, width = 1) {
    const p = new Path2D(d)
    if (fill) {
      c.fillStyle = fill
      c.fill(p)
    }
    if (stroke) {
      c.strokeStyle = stroke
      c.lineWidth = width
      c.stroke(p)
    }
  }
  function dot(x, y, r, color, h = r) {
    c.fillStyle = color
    c.beginPath()
    c.ellipse(x, y, r, h, 0, 0, PI * 2)
    c.fill()
  }
  function grad(g, colors) {
    colors.forEach((col, i) => g.addColorStop(i / (colors.length - 1), col))
    return g
  }
  const linear = (y, h, ...colors) =>
    grad(c.createLinearGradient(0, y, 0, y + h), colors)
  function glow(x, y, r, color) {
    dot(
      x,
      y,
      r,
      grad(c.createRadialGradient(x, y, 0, x, y, r), [
        color,
        color.slice(0, 7) + '00',
      ]),
    )
  }
  function person(x, y, s, t, run = false) {
    c.save()
    c.translate(x, y)
    c.scale(s, s)
    const ink = '#140e30'
    c.lineCap = 'round'
    for (let sign of [-1, 1]) {
      const step = run ? sign * sin(t * 10) * 14 : sign * 3
      path(
        'M0 -24 L' +
          step +
          ' -13 L' +
          (step * 1.2 - (run ? 8 : 0)) +
          ' ' +
          -Math.max(0, -step * 0.6),
        null,
        ink,
        4,
      )
      path(
        'M0 -38 l' + -step * 0.7 + ' 10 l' + -step * 0.4 + ' ' + (run ? -5 : 9),
        null,
        ink,
        3,
      )
    }
    dot(1, -46, 4.5, ink, 5.5)
    path('M-4 -41 Q-10 -36 -6 -20 L6 -20 5 -37 2 -41Z', ink)
    path('M3 -50 Q8 -47 4 -42 M5 -38 L6 -29', null, '#ffcfac', 0.8)
    path(
      'M3 -40 Q-9 -42 -17 ' +
        (-40 + sin(t * 2) * 3) +
        ' L-27 -36 Q-11 -39 2 -37Z',
      '#ff896f',
    )
    c.restore()
  }
  function paint(now) {
    if (!canvas.isConnected) return
    frame = requestAnimationFrame(paint)
    if (document.hidden || now - last < (reduce ? 100 : 25)) return
    last = now
    const t = reduce ? 1 : now / 1000,
      w = canvas.clientWidth,
      h = canvas.clientHeight,
      d = Math.min(
        devicePixelRatio,
        navigator.hardwareConcurrency < 5 ? 1 : 1.6,
      )
    if (!w || !h) return
    if (
      canvas.width !== Math.round(w * d) ||
      canvas.height !== Math.round(h * d)
    ) {
      canvas.width = Math.round(w * d)
      canvas.height = Math.round(h * d)
    }
    c.setTransform(d, 0, 0, d, 0, 0)
    const k = Number(canvas.dataset.kind ?? -1),
      end = canvas.dataset.end === '1',
      scroll = k < 0 ? Math.min(1, window.scrollY / h) : 0
    const elapsed = reduce
      ? 9
      : (now - Number(canvas.dataset.start || 0)) / 1000
    const progress = Math.min(1, elapsed / 3),
      ease = 1 - (1 - progress) ** 3
    const B = k >= 3 && k < 6,
      A = k >= 0 && k < 3,
      C = k >= 6
    const cam = canvas.take,
      compact = w <= 740 && h >= w
    const shift = Number(canvas.dataset.x || 0),
      u = Math.min(w, h),
      X = w * (k < 0 ? 0.73 : compact ? 0.5 : (cam?.x ?? 0.72)),
      Y =
        h *
        (k < 0
          ? 0.36
          : compact
            ? 0.29 + (cam?.lift || 0) * 0.25
            : (cam?.y ?? 0.41)),
      r = u * (k < 0 ? 0.176 : 0.18)
    const bg =
      (k>=0 && Object.hasOwn(skies,canvas.dataset.motif) && skies[canvas.dataset.motif]) ||
      palettes[k] ||
      (A
        ? ['#342455', '#d56d92', '#ffc38e', '#735187']
        : B
          ? ['#27204b', '#9573be', '#ffd1c6', '#392a67']
          : C
            ? ['#100d29', '#432675', '#f092ac', '#211841']
            : ['#100d29', '#302059', '#8a53ad', '#ffc39c'])
    c.fillStyle = linear(0, h * 0.85, ...bg)
    c.fillRect(0, 0, w, h)
    if(k>=0 && canvas.dataset.motif==='sketch'){
      c.fillStyle=(tones[+canvas.dataset.paint||0]||tones[0])+'55'
      c.fillRect(0,0,w,h)
    }
    glow(X, Y, u * 0.75, end ? '#ffbb8fbb' : '#cf81ef55')
    c.save()
    c.translate(0, k < 0 ? (1 - ease) * h * 0.33 : 0)
    for (const [x, y, a] of stars) {
      const sx = x * w + (X - w * 0.5) * 0.09 + shift * 8,
        sy = y * h * 0.75 + cos(t * 0.3 + x * 16) * 3
      dot(
        sx,
        sy,
        0.3 + a,
        'rgba(255,242,233,' + (0.53 + 0.36 * sin(t + y * 150)) + ')',
      )
      if (a > 0.96) {
        glow(sx, sy, 14, '#f7d6ff88')
        dot(sx, sy, 0.55, '#fff', 5)
        dot(sx, sy, 3, '#fff', 0.5)
      }
    }
    function planet(x, y, R, crescent = false) {
      glow(x, y, R * 1.65, '#ffadab88')
      c.save()
      c.translate(x, y)
      c.rotate(-0.44)
      const g = linear(-R, 2 * R, '#ffefce', '#ffb99b', '#dc75ac', '#794694')
      if (crescent) {
        c.beginPath()
        c.arc(0, 0, R, -0.75, PI * 1.25)
        c.bezierCurveTo(
          -R * 0.99,
          R * 0.59,
          R * 0.99,
          R * 0.59,
          R * 0.73,
          -R * 0.68,
        )
        c.fillStyle = '#ffedc6'
        c.fill()
      } else {
        dot(0, 0, R, g)
        c.beginPath()
        c.arc(0, 0, R, 0, PI * 2)
        c.clip()
        for (let i = 0; i < 42; i++)
          dot(
            R * sin(i * 35 + t * 0.04),
            R * cos(i * 9),
            R * 0.75,
            '#fff3c012',
            R * 0.014,
          )
      }
      c.restore()
    }
    if (!A && k !== 6 && k !== 8 && !['palms','visor'].includes(canvas.dataset.motif))
      planet(
        X + shift * 13,
        Y + sin(t * 0.4) * 5 + scroll * h * 0.06,
        r * (0.65 + 0.35 * ease),
        B || scroll > 0.45,
      )
    if (k < 0 || k === 6 || k === 7) {
      c.save()
      c.translate(X, Y)
      c.rotate(-0.32)
      c.strokeStyle = '#ffdeb583'
      c.lineWidth = 0.8
      c.beginPath()
      c.ellipse(0, 0, r * 1.89, r * 0.34, 0, 0, Math.PI)
      c.stroke()
      const a = t * 0.12
      dot(cos(a) * r * 1.89, sin(a) * r * 0.34, 4, '#fff3d4')
      c.restore()
    }
    for (let i = 0; i < 11; i++) {
      let x = ((i * 383 + t * (2 + (i % 3))) % (w + 420)) - 210,
        y = h * (0.46 + 0.19 * sin(i * 36)) + scroll * 65
      for (let j = 0; j < 7; j++)
        dot(
          x + j * 24,
          y + sin(j + i) * 6,
          80,
          '#ffeaf009',
          5 + 6 * (1 + cos(j)),
        )
    }
    const horizon = h * (0.77 - scroll * 0.16)
    for (let j = 0; j < 5; j++) {
      const base = horizon + j * h * 0.046 + scroll * h * 0.32
      const color =
        A || B
          ? [bg[1], bg[3], bg[0], '#101c30', '#071127'][j]
          : ['#835297', '#583a82', '#392760', '#201946', '#100e2b'][j]
      for (let i = 0; i < 27; i++) {
        const b = w / 22,
          x =
            (i - 2) * b +
            shift * (j + 1) * 5 +
            (X - w * 0.5) * 0.04 * j +
            sin(t * 0.14 + j) * 5
        const y =
          base -
          h *
            (0.08 + 0.24 * mountains[j][i]) *
            (0.24 + Math.abs(x / w - 0.57) * 1.48)
        path(
          'M' +
            (x - b * 4) +
            ' ' +
            (base + 3) +
            ' L' +
            x +
            ' ' +
            y +
            ' L' +
            (x + b * 4) +
            ' ' +
            (base + 3) +
            'Z',
          linear(y, base - y, color, j < 2 ? '#c879aa' : color),
        )
        path(
          'M' +
            x +
            ' ' +
            y +
            ' l' +
            b * 4 +
            ' ' +
            (base - y + 3) +
            ' h' +
            -b * 3 +
            'Z',
          '#ffc5b31c',
        )
      }
      c.fillStyle = color
      c.fillRect(0, base, w, h)
    }
    if (scroll > 0.05 || B || C) {
      c.save()
      c.globalAlpha = k < 0 ? scroll : 1
      c.fillStyle = linear(
        horizon,
        h - horizon,
        k < 0 ? '#c087b2' : bg[2],
        k < 0 ? '#51417e' : bg[3],
        k < 0 ? '#151334' : bg[0],
      )
      c.fillRect(0, horizon, w, h)
      for (let i = 0; i < 170; i++) {
        const f = i / 170,
          x = X + sin(i * 84 + t * 1.5) * u * (0.014 + f * 0.14)
        dot(
          x,
          horizon + (h - horizon) * f,
          1 + u * 0.057 * (1 + cos(i * 8 + t)),
          '#ffdeb552',
          0.7,
        )
      }
      c.restore()
    }
    if (k < 0) {
      c.save()
      c.translate(0, scroll * h * 0.65)
      path(
        'M0 ' +
          h +
          'V' +
          h * 0.84 +
          ' Q' +
          w * 0.34 +
          ' ' +
          h * 0.79 +
          ' ' +
          w * 0.59 +
          ' ' +
          h * 0.84 +
          ' L' +
          w * 0.694 +
          ' ' +
          h * 0.78 +
          ' L' +
          w * 0.72 +
          ' ' +
          h * 0.79 +
          ' L' +
          w * 0.66 +
          ' ' +
          h * 0.83 +
          ' V' +
          h +
          'Z',
        '#0e0b24',
      )
      person(0.675 * w, 0.793 * h, u / 510, t)
      c.restore()
    }
    if (k < 0) {
      let f = Math.min(1, elapsed / 2.5)
      if (reduce) f = 0.7
      c.beginPath()
      for (let i = 0; i <= 80; i++) {
        const a = (f * i) / 80
        c.lineTo(
          w * (0.08 + 0.82 * a),
          h * (0.73 - 0.58 * a - 0.19 * sin(a * PI)),
        )
      }
      c.strokeStyle = '#ffe1c9ae'
      c.lineWidth = 1.2
      c.stroke()
      c.save()
      c.translate(
        w * (0.08 + 0.82 * f),
        h * (0.73 - 0.58 * f - 0.19 * sin(f * PI)),
      )
      glow(0, 0, 42, '#ffbc79cc')
      dot(0, 0, 3, '#fff')
      c.restore()
    } else if (canvas.take)
      cast(c, canvas.take, X, Y, compact ? Math.min(u, h * 0.47) : u, t, {
        path,
        dot,
        glow,
        linear,
        planet,
      })
    c.restore()
  }
  frame = requestAnimationFrame(paint)
  return () => cancelAnimationFrame(frame)
}

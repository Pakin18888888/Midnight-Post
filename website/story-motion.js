import { skies, vignette } from './vignettes.js'
import { garden, accents } from './chapter-art.js'
import { gsap } from 'gsap'
const clamp = (x) => Math.max(0, Math.min(1, x))
const curve = (x) => clamp(x) ** 2 * (3 - 2 * clamp(x))
const { sin, cos, PI } = Math
// Normalised story coordinates. Entries are dramatic beats, not fixed page counts.
const beats = [
  [0.12, 0.39, 0.72, 1],
  [0.18, 0.5, 0.68, 1],
  [0.09, 0.42, 0.77, 1],
  [0.13, 0.33, 0.65, 1],
  [0.15, 0.44, 0.61, 1],
  [0.17, 0.36, 0.81, 1],
  [0.19, 0.43, 0.72, 1],
  [0.14, 0.38, 0.7, 1],
  [0.2, 0.46, 0.76, 1],
]
export function direct(canvas, k, index, count, long, end, reduced) {
  const last = canvas.take
  const track = beats[k],
    pos = (index * 3) / Math.max(1, count - 1),
    i = Math.floor(pos)
  const to = end
    ? 1.32
    : long
      ? 0.16
      : count === 1
        ? 0.78
        : gsap.utils.interpolate(track[i], track[Math.min(i + 1, 3)], pos - i)
  const same = last?.k === k && !last.end
  const take = (canvas.take = {
    k,
    end,
    p: same ? last.p : 0,
    flash: 0,
    x: last?.x ?? 0.72,
    y: last?.y ?? 0.41,
    zoom: last?.zoom ?? 0.9,
    lift: 0,
    push: 0,
    frame: same ? last.frame : 0,
  })
  if (!same) canvas.dataset.start = performance.now()
  const shot = end || long ? 0 : index % 3
  const pose = {
    push: 1,
    x: [0.73, 0.27, 0.5][shot],
    y: [0.425, 0.46, 0.265][shot],
    zoom: end ? 1 : long ? 1 : [1, 1.13, 0.78, 0.94, 1.04, 0.81][index % 6],
    lift: reduced ? 0 : [0, 0.05, -0.04][shot],
    frame: end ? count : long ? 0 : index,
  }
  if (reduced) Object.assign(take, pose, { p: to })
  const family = Math.floor(k / 3)
  const journey = gsap.timeline()
  if (!reduced && same && !long) {
    const accent = [
      { zoom: take.zoom * 0.93, lift: -0.025 },
      { lift: 0.078, zoom: take.zoom * 1.035 },
      { zoom: take.zoom * 1.065, lift: 0.026 },
    ][family]
    journey.to(take, {
      ...accent,
      duration: end ? 0.36 : [0.14, 0.29, 0.4][family],
      ease: 'sine.inOut',
    })
  }
  return journey.to(take, {
    ...pose,
    p: to,
    duration: reduced ? 0 : end ? 3.6 : 1.65 + Math.abs(to - take.p) * 1.3,
    ease: end
      ? ['power3.inOut', 'sine.inOut', 'power2.inOut'][family]
      : ['power2.out', 'sine.inOut', 'power1.inOut'][family],
  })
}
export function cast(c, take, X, Y, u, t, tools) {
  const { path, dot, glow, linear, planet } = tools
  const { k, p, flash } = take
  const a = Math.min(p, 1),
    z = curve((p - 1) / 0.32),
    beat = sin(PI * z)
  const ink = '#17102f',
    cream = '#fff4ce'
  c.save()
  c.translate(X, Y)
  const scale =
    (u / 525) * (1 + (0.1 + 0.08 * (k % 3)) * sin(a * PI) + beat * 0.08)
  const push = sin(PI * take.push)
  const close =
    k === 8
      ? 1.21 + 0.92 * curve((p - 0.54) / 0.42)
      : k === 6
        ? 1 + 0.36 * curve((p - 0.55) / 0.4)
        : k === 0
          ? 1.07
          : 1.1
  const zoom = take.zoom * close * (1 + 0.13 * push)
  c.translate(-sin(take.frame * 1.7) * push * u * 0.033, push * u * 0.018)
  const portrait =
    c.canvas.height >= c.canvas.width && c.canvas.clientWidth <= 740
  const limit =
    k === 8
      ? portrait
        ? 2.24
        : Math.min(2.05, (((Y - 35) / 108) * 525) / u)
      : k === 0
        ? 1.36
        : 1.53
  const lens = Math.min(scale * zoom, (u / 525) * Math.max(0.86, limit))
  const pull = k===8 && c.canvas.dataset.motif==='voice' ? 1-.21*z : 1
  c.scale(lens*pull, lens*pull)
  c.lineCap = 'round'
  function line(points, color, width) {
    c.beginPath()
    for (const [x, y] of points) c.lineTo(x, y)
    c.strokeStyle = color
    c.lineWidth = width
    c.stroke()
  }
  function actor(x, y, female, walk, talk, reach = 0, seat = 0, customArms = false) {
    c.save()
    c.translate(x, y)
    if (female) c.scale(-0.94, 0.94)
    const step = sin(p * 65) * walk
    c.translate(0, -Math.abs(step) * 3)
    for (const side of [-1, 1]) {
      const dx = side * step * 17
      line(
        [
          [0, -30],
          [dx * 0.4 + 3 + seat * 13, -16 - seat * 12],
          [dx + side * 4 + seat * 17, -2 - seat * 10],
          [dx + side * 4 + seat * 17 + 4, -2 - seat * 10],
        ],
        ink,
        5,
      )
    }
    if (female)
      path('M-5 -56Q-20 -39 -19 -52Q-14 -58 -13 -69Q-9 -81 2 -72L4 -52Z', ink)
    dot(0, -65 + talk * sin(t * 3), 9, ink, 10)
    path('M-6 -69Q0 -79 9 -69L11 -64L6 -66L0 -56Z', ink)
    path(
      female
        ? 'M-5 -57Q-11 -54 -8 -44L-17 -20Q0 -16 14 -22L7 -44Q10 -55 3 -57Z'
        : 'M-5 -57Q-13 -52 -10 -29L10 -29L8 -52L3 -57Z',
      ink,
    )
    if (!customArms) line(
      [
        [-6, -51],
        [-11 - step * 5, -40],
        [-10 - step * 12, -32],
      ],
      ink,
      4,
    )
    if (!customArms) line(
      [
        [5, -51],
        [11 + step * 5, -40],
        [
          10 + step * 13 + talk * (10 + 3 * sin(t * 3)) + reach * 9,
          -32 - talk * (14 + 5 * cos(t * 3)) - reach * 4,
        ],
      ],
      ink,
      4,
    )
    path('M7 -71Q11 -65 7 -60M6 -55L9 -49', null, '#ffdab7', 1.2)
    path(
      'M5 -56Q-13 -54 -26 -60Q-32 -62 -38 -57Q-24 -58 -14 -53L5 -53Z',
      female ? '#ffacac' : '#ffce85',
    )
    c.restore()
  }
  function star(x, y, r) {
    glow(x, y, r * 4, '#ffbc84aa')
    c.save()
    c.translate(x, y)
    c.scale(r, r)
    path('M0 -1Q.09 -.1 .76 0Q.1 .1 0 1Q-.1 .1 -.76 0Q-.09 -.1 0 -1', cream)
    c.restore()
  }
  function trace(fn, amount) {
    const pts = Array.from({ length: 75 }, (_, j) => fn((amount * j) / 74))
    line(pts, '#ffe7bbac', 1.3)
    star(...pts.at(-1), 9 + flash * 12)
  }
  const meet = curve((a - 0.38) / 0.29),
    talk = curve((a - 0.57) / 0.12) * (1 - curve((a - 0.8) / 0.18))
  const gap = 110 - 76 * meet - 16 * curve((a - 0.76) / 0.24)
  const walk = sin(PI * clamp(a / 0.36)) + sin(PI * clamp((a - 0.43) / 0.26))
  const motif = c.canvas.dataset.motif
  if (Object.hasOwn(skies,motif)) {
    vignette({c,motif,t,take,z,actor,line,dot,glow,path,star,curve,ink,cream,linear})
  } else if (k === 5 && motif === 'flowers') {
    garden({c,actor,ink,curve,a,z,t,line,dot,glow,path})
  } else if (k === 6 && motif === 'edit') {
    const tones = ['#61edf7', '#ffbd92', '#db99ff']
    for (let side of [-1, 1]) {
      const x = side * 98
      glow(x, -48, 72, side > 0 ? '#e680ff87' : '#65deff87')
      dot(x, -48, 36, ink)
      for (let i = -6; i <= 6; i++) {
        const v =
          4 +
          Math.abs(sin(i * 6.8 + t * 5)) * 15 * (1 + side * sin(t * 3)) * 0.5
        line(
          [
            [x + i * 4, -48 - v],
            [x + i * 4, -48 + v],
          ],
          tones[side + 1],
          2,
        )
      }
    }
    for (let i = 0; i < 3; i++)
      dot(i * 14 - 14, -48 + 4 * sin(t * 3 + i), 3, cream)
    path('M-172 13H172V102H-172Z', '#171431')
    for (let i = 0; i < 12; i++) {
      c.fillStyle = tones[i % 3]
      c.globalAlpha = a * 12 > i ? 1 : 0.22
      c.fillRect(-160 + (i % 4) * 80, 26 + Math.floor(i / 4) * 23, 74, 17)
    }
    c.globalAlpha = 1
    line(
      [
        [-160 + 320 * a, 12],
        [-160 + 320 * a, 110],
      ],
      cream,
      2,
    )
    star(-160 + 320 * a, 12, 9)
  } else if (k === 7 && motif === 'kitchen') {
    glow(0, 17, 172, '#ffb35388')
    path('M-177 74H177V95H-177Z', ink)
    for (const side of [-1, 1]) {
      c.save()
      c.translate(side * 85, -55)
      c.rotate(side * 0.12)
      path('M-38 0V-47L0 -80L38 -47V0Z', '#372247')
      path('M-44 -46L0 -83L44 -46', null, cream, 4)
      dot(0, -32, 11, cream)
      c.restore()
    }
    for (let j = 0; j < 7; j++)
      dot(-54 + j * 18, -62 + sin(t * 3 + j) * 6, 2, cream)
    c.save()
    c.translate(0, 44)
    c.rotate(0.09 * sin(t * 3))
    path(
      'M-94 -16H90L152 -45L157 -35L85 -2Q76 30 30 30H-28Q-72 30 -94 -16Z',
      ink,
    )
    dot(0, -16, 91, '#af7266', 14)
    dot(0, -18 - 40 * Math.abs(sin(t * 2)) * (1 - a), 58, cream, 14)
    dot(0, -22 - 40 * Math.abs(sin(t * 2)) * (1 - a), 20, '#ffaf39', 13)
    c.restore()
    if (a > 0.6)
      for (let j = 0; j < 3; j++) star(j * 39 - 39, -17 - 13 * sin(j + t), 7)
  } else if (k === 8) {
    const street = curve((a - 0.43) / 0.16),
      sit = curve((a - 0.78) / 0.11)
    const near = curve((a - 0.5) / 0.25),
      dist = 98 - 70 * near
    planet(85, -57, 21, true)
    c.save()
    c.globalAlpha = street
    for (let j = -12; j < 24; j++) {
      const x = j * 42 - 202 - 36 * near,
        h = 48 + 40 * (1 + sin(j * 89))
      c.fillStyle = linear(-45, 125, '#574066', '#332549')
      c.fillRect(x, 80 - h, 41, h)
      for (let m = 0; m < 7; m++)
        if (sin(m * j + 3) > 0) {
          c.fillStyle = '#ffbd88'
          c.fillRect(
            x + 7 + (m % 3) * 10,
            88 - h + Math.floor(m / 3) * 14,
            5,
            7,
          )
        }
    }
    const pavement = linear(76, 61, '#17102f', '#1b1438bb', '#1b143800')
    c.fillStyle = pavement
    c.fillRect(-710, 76, 1420, 62)
    c.globalAlpha = sit
    line(
      [
        [-68, 47],
        [68, 47],
      ],
      '#ed966e',
      8,
    )
    for (const x of [-55, 55])
      line(
        [
          [x, 49],
          [x, 83],
        ],
        ink,
        5,
      )
    c.restore()
    if (street < 1) {
      c.save()
      c.globalAlpha = 1 - street
      for (let j = 0; j < 36; j++) {
        const h = 5 + Math.abs(cos(j + t * 3) * sin(j * 5 + t)) * 26
        line(
          [
            [j * 5 - 88, -51 - h],
            [j * 5 - 88, -51 + h],
          ],
          j < 18 ? '#ffd5b7' : '#ffa9ca',
          2,
        )
      }
      for (let j = 0; j < Math.floor(a * 10); j++) {
        const x = j % 2 ? 34 : -34,
          y = -4 + j * 19
        c.fillStyle = j % 2 ? '#ffb7cb' : '#fff1d2'
        c.beginPath()
        c.roundRect(x - 25, y - 9, 50, 18, 8)
        c.fill()
        for (let n = -1; n <= 1; n++) dot(x + n * 9, y, 2, ink)
      }
      c.restore()
    }
    glow(0, 28, 141, '#ffa677ac')
    for (const sign of [-1, 1]) glow(sign * dist, 35, 58, '#ffbc91aa')
    const stride = sin(PI * clamp((a - 0.5) / 0.28))
    actor(-dist, 78 - 3 * sit, false, stride, 0.45 + 0.4 * sin(t * 2), 0, sit)
    actor(dist, 78 - 3 * sit, true, stride, 0.45 - 0.4 * sin(t * 2), 0, sit)
    if (a > 0.81)
      trace(
        (q) => [
          46 * sin(q * 2 * PI) ** 3,
          -48 -
            3 *
              (13 * cos(q * 2 * PI) -
                5 * cos(q * 4 * PI) -
                2 * cos(q * 6 * PI) -
                cos(q * 8 * PI)),
        ],
        curve((p - 0.81) / 0.39),
      )
  } else if (k >= 6) {
    // A walk, a glimpse, a conversation, hands meeting.
    const y = 79
    if (k === 6) {
      for (const side of [-1, 1]) planet(side * gap, y + 68, 68)
      trace(
        (q) => [-gap + 2 * gap * q, y - 83 - 52 * sin(q * PI)],
        curve((a - 0.33) / 0.47),
      )
    } else {
      if (k === 7) {
        const open = curve((a - 0.18) / 0.29)
        glow(83, 0, 142, '#ffc194cc')
        c.fillStyle = linear(-88, 168, cream, '#ff9991')
        c.fillRect(50, -88, 68, 168)
        c.fillStyle = ink
        c.fillRect(51, -87, 66 * (1 - open), 165)
        path('M50 79L118 79L204 149L-119 149Z', '#ffe2ba60')
      } else {
        for (let j = 0; j < 3; j++) {
          const d = a * 3 - j
          c.globalAlpha = clamp(1 - Math.abs(d) * 0.9)
          planet(120 - 175 * d, -62 + 34 * j, 32 + 22 * j, j === 1)
        }
        c.globalAlpha = 1
      }
      path('M-213 150Q-202 79 -114 79H119Q193 80 217 167Q-5 114 -213 150', ink)
    }
    actor(
      -gap - 52 * (1 - curve(a / 0.29)),
      y,
      false,
      walk,
      talk * (0.55 + 0.45 * sin(t * 2)),
      curve((a - 0.8) / 0.18),
    )
    c.globalAlpha = curve((a - 0.25) / 0.15)
    actor(
      gap,
      y,
      true,
      sin(PI * meet),
      talk * (0.55 - 0.45 * sin(t * 2)),
      curve((a - 0.8) / 0.18),
    )
    c.globalAlpha = 1
    if (talk > 0)
      for (let j = 0; j < 3; j++)
        dot(-9 + j * 9, -9 + sin(t * 4 - j) * 3, 2 * talk, cream)
    if (a > 0.78)
      trace(
        (q) => [
          62 * sin(q * 2 * PI) ** 3,
          -64 -
            4 *
              (13 * cos(q * 2 * PI) -
                5 * cos(q * 4 * PI) -
                2 * cos(q * 6 * PI) -
                cos(q * 8 * PI)),
        ],
        curve((p - 0.78) / 0.42),
      )
  } else if (k < 3) {
    const blue = '#68e5ff',
      gold = '#ffcc65'
    function box(x, y, w, h, r, col) {
      c.beginPath()
      c.roundRect(x, y, w, h, r)
      c.fillStyle = col
      c.fill()
    }
    function label(str, x, y, color, size = 12) {
      c.fillStyle = color
      c.textAlign = 'center'
      c.font = 'bold ' + size + 'px monospace'
      c.fillText(str, x, y)
    }
    if (k === 0) {
      // Co-op arcade: lobby, late-night defeat, reconnect and launch.
      glow(0, 0, 232, '#33ddff55')
      box(-173, -110, 346, 213, 20, '#071632')
      box(
        -167,
        -104,
        334,
        201,
        16,
        linear(-105, 205, '#21357b', '#0a173d', '#121932'),
      )
      for (let j = 0; j < 42; j++)
        dot(sin(j * 52) * 152, cos(j * 32) * 74, 1, '#b1ecff99')
      for (let j = 0; j < 13; j++)
        line(
          [
            [0, 20],
            [j * 26 - 156, 89],
          ],
          '#547aff4d',
          1,
        )
      for (let j = 0; j < 5; j++)
        line(
          [
            [-153, 23 + j * j * 4],
            [153, 23 + j * j * 4],
          ],
          '#7bcfff44',
          1,
        )
      const loss = curve((a - 0.18) / 0.17) * (1 - curve((a - 0.48) / 0.19)),
        fly = curve((p - 0.71) / 0.54)
      label('P1   ◆ ◆', -112, -80, blue)
      label('◆ ◆   P2', 112, -80, gold)
      label(
        motif === 'lobby'
          ? a < 0.25
            ? 'ONLINE'
            : a < 0.55
              ? 'AWAY'
              : 'CO-OP'
          : a < 0.28
            ? '22:00'
            : a < 0.58
              ? '02:00'
              : 'CO-OP',
        0,
        -80,
        cream,
        16,
      )
      for (const side of [-1, 1]) {
        const col = side === 1 ? gold : blue
        c.save()
        c.translate(
          side * (94 - 55 * a),
          25 + sin(t * 3 + side) * 5 + 32 * loss - 80 * fly,
        )
        c.rotate(loss * side * 1.2)
        glow(0, 0, 43, side === 1 ? '#ffba5966' : '#6ddcff66')
        path('M0 -23L6 -6H12V1H18V12L5 8V14H-5V8L-18 12V1H-12V-6H-6Z', col)
        path('M-5 15L0 29L5 15Z', cream)
        box(-3, -7, 6, 10, 1, ink)
        c.restore()
      }
      if (a < 0.55) {
        for (let j = 0; j < 3; j++) {
          const x = (j - 1) * 42 + sin(t * 2) * 12,
            y = -47 + 4 * cos(j + t)
          box(x - 11, y, 22, 12, 2, '#ff86ad')
          box(x - 6, y - 4, 12, 6, 1, '#ff86ad')
          box(x - 6, y + 3, 3, 3, 0, ink)
          box(x + 3, y + 3, 3, 3, 0, ink)
        }
      }
      if (loss > 0.48)
        label(motif === 'lobby' ? 'WAITING…' : 'GAME OVER', 0, 4, '#ffb09e', 22)
      if (a > 0.57 && a < 0.86) {
        box(-44, -44, 88, 34, 14, cream)
        label('เล่นปะ', 0, -21, ink, 17)
      }
      if (a >= 0.86) star(0, -38, 18 + 7 * sin(t * 3))
      for (const side of [-1, 1]) {
        c.save()
        c.translate(side * 97, 104 + sin(t + side) * 3)
        c.rotate(side * 0.19)
        path(
          'M-39 20Q-38 -23 -19 -19H19Q38 -23 39 20Q35 32 20 15H-20Q-35 32 -39 20',
          side === 1 ? gold : blue,
        )
        box(-25, -5, 16, 5, 1, ink)
        box(-20, -10, 5, 16, 1, ink)
        dot(15, 2, 4, ink)
        dot(23, -6, 4, ink)
        c.restore()
      }
    } else if (k === 1) {
      box(-145, 55, 290, 12, 6, ink)
      box(-90, -69, 180, 116, 9, ink)
      box(-82, -60, 164, 97, 4, '#fff1d6')
      for (let j = 0; j < 12 * a; j++)
        box(
          -70,
          -46 + j * 6,
          30 + 25 * (1 + sin(j)),
          3,
          1,
          j % 3 ? '#da795b' : '#684164',
        )
      label(Math.round(100 * a) + '%', 48, 3, ink, 18)
      box(-106, 43, 212, 12, 4, '#ffcb8d')
      for (const side of [-1, 1]) {
        c.save()
        c.translate(side * 130, -48 + sin(t + side) * 6)
        c.rotate(0.12 * side)
        box(-28, -26, 56, 52, 1, side === 1 ? gold : cream)
        label(side === 1 ? 'B' : 'A', 0, 6, ink, 20)
        c.restore()
      }
      if (a > 0.88) star(90, -70, 24)
    } else if (motif === 'football') {
      box(-178, -107, 356, 218, 17, ink)
      box(-168, -98, 336, 196, 10, '#167554')
      for (let j = 0; j < 6; j++)
        box(j * 56 - 166, -96, 28, 191, 0, '#ffffff0f')
      line(
        [
          [0, -96],
          [0, 96],
        ],
        cream,
        1,
      )
      dot(0, 0, 44, '#c9ffd6')
      dot(0, 0, 42, '#1b845e')
      for (const side of [-1, 1]) {
        const x = side * 163
        line(
          [
            [x, -52],
            [x - side * 41, -52],
            [x - side * 41, 52],
            [x, 52],
          ],
          cream,
          2,
        )
        box(x - 6, -22, 12, 44, 2, cream)
        for (let i = 0; i < 4; i++) {
          const y = (i - 1.5) * 36 + 9 * sin(i + t),
            xx = side * (48 + i * 18 - 20 * sin(a * PI + i))
          dot(xx, y, 10, ink)
          dot(xx, y - 2, 8, side > 0 ? gold : blue)
        }
      }
      const q = curve((a - 0.18) / 0.52),
        x = -111 + 270 * q,
        y = 23 * sin(PI * q * 2)
      dot(x, y, 13, cream)
      dot(x, y, 6, ink)
      box(-54, -117, 108, 32, 7, ink)
      label(a > 0.68 ? 'GOAL!' : 'VS', 0, -95, cream, 18)
      if (a > 0.68) star(145, -23, 18)
    } else {
      box(-169, 77, 338, 7, 3, cream)
      box(135, -92, 6, 169, 2, ink)
      box(124, -94, 12, 67, 2, cream)
      box(77, -42, 52, 5, 2, gold)
      for (let j = 0; j < 5; j++)
        line(
          [
            [79 + j * 11, -37],
            [88 + j * 7, -8],
          ],
          cream,
          1,
        )
      const shot = curve((a - 0.28) / 0.72),
        bx = -106 + 209 * shot,
        by = 12 - 144 * sin(shot * PI)
      actor(-126, 76, false, walk, shot)
      actor(-43, 76, false, walk, 1 - shot)
      dot(bx, by, 17, '#ff922f')
      line(
        [
          [bx - 16, by],
          [bx + 16, by],
        ],
        ink,
        2,
      )
      line(
        [
          [bx, by - 16],
          [bx, by + 16],
        ],
        ink,
        2,
      )
      if (a > 0.96) star(104, -63, 20)
    }
  } else {
    if (k === 3)
      for (let j = 0; j < 5; j++) {
        const f = curve((p * 1.7 - j * 0.19) / 0.81),
          x = (j - 2) * 65 + 9 * sin(t + j),
          y = 175 - 255 * f + 35 * sin(j * 4) - z * 90
        line(
          [
            [x, y],
            [x + 5, y + 60],
          ],
          cream,
          1,
        )
        dot(x, y, 23, linear(y - 30, 60, cream, '#ff969f', '#943767'), 30)
        star(x + 5, y + 60, 6)
      }
    if (k === 4) {
      path('M63 98L80 -53H101L119 98Z', ink)
      path('M69 -53V-78L90 -94L111 -78V-53Z', cream)
      c.save()
      c.translate(90, -65)
      c.rotate(-0.53 + a * 1.18 + flash * 0.4)
      path('M0 0L-385 -47V47Z', '#fff4cc66')
      c.restore()
      glow(90, -65, 70, '#ffcc77dd')
    }
    if (k === 5)
      for (let j = 0; j < 11; j++) {
        const f = curve((p * 15 - j) / 4),
          x = j * 34 - 170,
          y = 98 - f * (88 + 50 * cos(j * 5))
        line(
          [
            [x, 98],
            [x - 5, y + 16],
            [x, y],
          ],
          '#fff0cc',
          1,
        )
        c.save()
        c.translate(x, y)
        c.scale(f, f)
        c.rotate(t * 0.18 + j)
        for (let b = 0; b < 7; b++) {
          c.rotate((PI * 2) / 7)
          dot(0, 12, 6, '#ffc1c4cf', 14)
        }
        star(0, 0, 7)
        c.restore()
      }
    const boat = -152 + 184 * a
    c.save()
    c.translate(boat, 96 + 3 * sin(t * 2))
    c.rotate(0.03 * sin(t))
    path('M-60 -4Q-12 4 60 -4L38 13H-35Z', ink)
    c.scale(0.64, 0.64)
    actor(0, 0, false, 0, 0)
    c.restore()
    for (let j = 0; j < 14; j++)
      dot(boat + 8 * sin(j + t), 114 + j * 3, 38 - j * 2, '#ffefcd72', 0.7)
  }
  accents({c,motif,frame:take.frame,z,t,curve,actor,ink,star,line,dot,glow,path})
  if(motif==='voice' && z>0 && z<1){
    c.save()
    c.globalAlpha*=beat
    c.translate(200-400*z,-83)
    c.rotate(-.09)
    for(let i=0;i<9;i++){
      c.save()
      c.translate((i-4)*54,0)
      c.fillStyle='#23122d'
      c.fillRect(-27,-24,54,48)
      c.fillStyle=cream
      for(let j=-22;j<24;j+=7)for(const y of [-22,19])c.fillRect(j,y,4,3)
      c.beginPath()
      c.rect(-25,-17,50,34)
      c.clip()
      c.fillStyle='#955885'
      c.fillRect(-25,-17,50,34)
      c.scale(.135,.135)
      cast(c,{...take,p:.2+.1*i,frame:i,zoom:1,flash:0,push:0},0,0,440,t,tools)
      c.restore()
    }
    c.restore()
  }
  if (flash) star(0, -35, flash * 32)
  c.restore()
  if (z > 0) {
    c.save()
    c.globalCompositeOperation = 'lighter'
    c.globalAlpha = 0.18 + 0.56 * beat
    glow(X, Y, u * (0.2 + z), '#ffae79')
    for (let j = 0; j < 96; j++) {
      const ang = j * 2.4,
        rad = u * (0.05 + (0.65 * ((j * 73) % 97)) / 97) * z
      let x = X + cos(ang) * rad,
        y = Y + sin(ang) * rad + z * z * 38
      switch (k) {
        case 0:
          y -= Math.abs(x - X) * 0.42
          break
        case 1:
          x += sin(ang) * rad * 0.75
          y -= rad * 0.36
          break
        case 2:
          x = X + Math.round((cos(ang) * rad) / 24) * 24
          y = Y + Math.round((sin(ang) * rad) / 24) * 24
          break
        case 3:
          y = Y - rad + beat * 35
          x += sin(z * 5 + j) * 20
          break
        case 4:
          y = Y + sin(ang + z * 6) * rad * 0.22
          break
        case 5: {
          const petal = cos(ang * 5)
          x = X + cos(ang) * rad * petal
          y = Y + sin(ang) * rad * petal
          break
        }
        case 6:
          if (j % 2) {
            x = X + u * 0.27 * z * sin(ang) ** 3
            y =
              Y -
              u *
                0.016 *
                z *
                (13 * cos(ang) -
                  5 * cos(2 * ang) -
                  2 * cos(3 * ang) -
                  cos(4 * ang))
          }
          break
        case 7:
          x = X + Math.sign(cos(ang)) * (rad * 0.55 + u * 0.12 * z)
          break
        case 8:
          x = X + cos(ang + z * 3) * rad
          y = Y + sin(ang + z * 3) * rad * 0.7
          break
      }
      c.globalAlpha = 0.25 + 0.74 * beat
      c.fillStyle = cream
      if (k === 2) c.fillRect(x, y, 4, 6)
      else if (j % 6 === 0) star(x, y, 3 + 7 * beat)
      else
        line(
          [
            [x, y],
            [x - cos(ang) * beat * 27, y - sin(ang) * beat * 27],
          ],
          j % 2 ? cream : '#ffacc9',
          1.4,
        )
    }
    c.restore()
  }
}

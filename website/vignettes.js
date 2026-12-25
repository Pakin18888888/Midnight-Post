import { specials, special } from './specials.js'
import { reels, playReel } from './reels.js'
import { chapters, playChapter } from './campus.js'
import { year } from './config.js'
export const tones = ['#85d8ff', '#ffa4c9', '#ffcf71', '#83d9b1', '#b9a0ff']
export const skies = {
  ...chapters,...reels,...specials,
  reunion: ['#15284d', '#58598e', '#ffb693', '#46376e'],
  rivalry: ['#061638', '#12396a', '#70c795', '#0c435a'],
  paths: ['#082838', '#257173', '#ffad75', '#30435e'],
  globe: ['#14375c', '#628fc1', '#ffd394', '#417784'],
  toast: ['#280f25', '#832d47', '#ff974c', '#562343'],
  award: ['#180d32', '#9c2456', '#ff917b', '#4d153e'],
  sketch: ['#17324a', '#487498', '#a4d8d1', '#34425e'],
}
const { sin, cos, PI } = Math
export function vignette({
  c,
  motif,
  t,
  take,
  z,
  actor,
  line,
  dot,
  glow,
  path,
  star,
  curve,
  ink,
  cream,
  linear,
}) {
  const f = take.frame,
    n = Math.round(f),
    beat = sin(z * PI),
    side = [-1, 1],
    gold = '#ffc86c',
    rose = '#ff86a6',
    mint = '#99eed3'
  function place(x, y, s, angle, draw) {
    c.save()
    c.translate(x, y)
    c.rotate(angle)
    c.scale(s, s)
    draw()
    c.restore()
  }
  function box(x, y, w, h, color, r = 3) {
    c.fillStyle = color
    c.beginPath()
    c.roundRect(x, y, w, h, r)
    c.fill()
  }
  function label(text, x, y, size, color = cream) {
    c.textAlign = 'center'
    c.font = 'bold ' + size + 'px sans-serif'
    c.fillStyle = color
    c.fillText(text, x, y)
  }
  function pair(gap = 42, y = 49, both = false, seat = 0) {
    for (const j of side)
      actor(j * gap, y, !both && j > 0, sin(PI * take.push), 1, 0, seat)
  }
  function hall(x, y, s) {
    place(x, y, s, 0, () => {
      box(-74, -55, 148, 55, ink)
      for (let i = -3; i <= 3; i++) {
        box(i * 20 - 5, -45, 10, 15, gold)
        box(i * 20 - 5, -22, 10, 21, '#655880')
      }
      path('M-83 -54L0 -86L83 -54Z', '#403560')
      dot(0, -68, 9, cream)
      line(
        [
          [0, -74],
          [0, -68],
          [5, -65],
        ],
        ink,
        1.5,
      )
    })
  }
  function desk(y) {
    box(-99, y, 198, 7, gold)
    for (const j of side) box(j * 84 - 3, y + 7, 6, 42, ink)
  }
  function chat() {
    for (let j = 0; j < 3; j++)
      dot((j - 1) * 12, -50 + 4 * sin(t * 4 + j), 3, cream)
  }
  function memories() {
    for (let i = 0; i < 3; i++)
      place((i - 1) * 90, -42 + 7 * sin(t + i), 0.68, (i - 1) * 0.18, () => {
        box(-55, -53, 110, 110, cream)
        box(-49, -47, 98, 85, linear(-47, 38, '#536db6', '#ffc693'))
        if (!i) hall(0, 30, 0.57)
        else place(0, 32, 0.65, 0, () => pair(30, 0, motif === 'paths'))
      })
  }
  function globe() {
    place(0, 0, 1 - 0.27 * beat, beat * PI * 2, () => {
      glow(0, 0, 138, '#ffecaa70')
      dot(0, 0, 83, linear(-83, 83, '#aff0d9', '#5197ba', '#314779'))
      path(
        'M-78 -23Q-41 -77 2 -58L31 -25L9 5L-16 1L-33 35L-56 11Z M22 31L68 0L79 18L51 56L8 73Z',
        '#77bc91',
      )
      hall(0, -74, 0.47)
      place(0, 75, 0.44, PI, () => hall(0, 0, 1))
      for (const j of side) {
        c.setLineDash([3, 5])
        line(
          Array.from({ length: 36 }, (_, i) => [
            j * 54 * sin((i * PI) / 35),
            -73 + i * 4.2,
          ]),
          cream,
          2,
        )
        c.setLineDash([])
      }
      star(0, 71, 10)
    })
  }
  function drink(j, progress) {
    place(j * (85 - 69 * progress), 22, 1, -j * 0.24 * progress, () => {
      path('M-21 -47L-14 17Q0 22 14 17L21 -47Z', '#ffeed957', cream, 2)
      path('M-17 -30L-11 14Q0 18 11 14L17 -30Z', '#f79e45')
      dot(0, -31, 17, cream, 4)
      for (let i = 0; i < 6; i++)
        dot(9 * sin(i * 9), 9 - ((t * 16 + i * 7) % 36), 1, cream)
    })
  }
  function paint() {
    const color = tones[+c.canvas.dataset.paint || 0]
    const open = curve(f / 2),
      wide = curve((f - 2) / 1.8) * (1 - z)
    place(0, 0, 1 + wide * 0.24, -0.06 * (1 - wide), () => {
      box(-136, -92, 272, 192, '#386057', 9)
      box(-130, -88, 260, 182, '#fff1d9')
      for (let i = -4; i <= 4; i++) box(-141, i * 19, 19, 6, ink)
      c.save()
      c.beginPath()
      c.rect(-121, -78, 242, 158)
      c.clip()
      if (f >= 1.5) {
        c.beginPath()
        c.arc(0, 8, Math.min(170, (f - 1.5) * 275), 0, PI * 2)
        c.clip()
        box(-122, -80, 244, 165, linear(-78, 80, color, '#fff0bb'))
        dot(57, -42, 22, cream)
        path('M-125 20L-81 -38L-20 10L9 -17L128 27V87H-125Z', '#39799788')
        path('M-125 7Q-53 69 125 4V86H-125Z', '#498874')
        for (let i = 0; i < 38; i++) {
          let x = ((i * 67) % 236) - 118,
            y = 41 + (i % 5) * 9
          line(
            [
              [x, y],
              [x + 2 * sin(t + i), y - 12],
            ],
            mint,
            1,
          )
          for (let j = 0; j < 5; j++)
            dot(
              x + 2 * sin(t + i) + 3 * cos(j * 1.257),
              y - 12 + 3 * sin(j * 1.257),
              2.5,
              i % 2 ? color : cream,
            )
        }
      }
      if (n < 2) {
        if (n === 0) {
          place(120, -78, 1, 0, () => {
            c.scale(1 - curve(take.push), 1)
            box(-240, 0, 240, 156, '#456f6a')
          })
        }
        c.strokeStyle = ink
        c.lineWidth = 2
        c.setLineDash([Math.max(1, open * 810), 900])
        c.stroke(
          new Path2D(
            'M-66 53Q-59 23 -20 17Q-60 -80 0 -63Q66 -74 29 17Q61 30 70 54 M-25 -25Q-11 -27 8 -48Q18 -32 29 -29Q28 19 0 21Q-24 16 -25 -25',
          ),
        )
        c.setLineDash([])
        if (n) {
          for (let j of side)
            dot(j * 12, -14, 2, ink, sin(t * 3) > 0.94 ? 0.6 : 3)
          c.stroke(new Path2D('M-7 1Q0 9 7 1'))
        }
      } else if (z < 0.45) {
        actor(-12, 54, true, 0, 0, 1, 1)
        box(-57, 0, 28, 33, cream)
        line(
          [
            [-42, 33],
            [-52, 56],
          ],
          ink,
          3,
        )
      } else {
        label(
          String(year).slice(0, Math.ceil(curve((z - 0.45) / 0.38) * 4)),
          0,
          10,
          56,
          ink,
        )
        label(c.canvas.dataset.signature || '', 77, 69, 14)
        star(-75, -50, 11)
      }
      c.restore()
      if (f < 3)
        place(-67 + f * 51, 43 - 48 * sin(f * 2), 1, 0.54, () => {
          box(-5, -103, 10, 90, gold)
          path('M-5 -14H5L0 0Z', ink)
        })
    })
  }
  if(Object.hasOwn(specials,motif))return special({c,t,motif,take,z,actor,line,dot,glow,path,star,curve,ink,cream,place,box,label,pair,hall})
  if(Object.hasOwn(reels,motif))return playReel({c,t,motif,take,z,actor,line,dot,glow,star,curve,ink,cream,place,box,label,pair,hall})
  if(Object.hasOwn(chapters,motif))return playChapter({c,t,motif,take,z,actor,line,dot,glow,path,star,curve,ink,cream,linear,place,box,label,pair,hall,desk,chat})
  c.save()
  const sweep = sin(PI * take.push)
  const focus = {
    reunion: [0, -12, 0.16],
    rivalry: [-26, 4, 0.3],
    paths: [24, 10, -0.09],
    globe: [0, 18, 0.29],
    toast: [14, -6, 0.31],
    award: [0, -18, 0.09],
    sketch: [-12, -8, 0.19],
  }[motif]
  const lens = 0.9 * (1 + focus[2] * sweep)
  c.translate(focus[0] * sweep, focus[1] * sweep)
  c.scale(lens, lens)
  if (motif === 'globe' || motif === 'toast') c.rotate(sweep * 0.1)
  if (motif === 'paths' && n === 0) {
    hall(0, -21, 0.84)
    for (const j of side)
      actor(j * (96 - 130 * curve(take.push)), 62 + j * 8, false, sweep, 0)
    c.restore()
    return
  }
  switch (motif) {
    case 'sketch':
      paint()
      break
    case 'reunion':
      if (n === 0 || z > 0.4) {
        hall(0, -21, 0.8)
        place(0, 63, 0.65, 0, () => pair(35, 0))
        if (z > 0.4) pair(85, 63)
      } else if (n === 1) {
        for (let j of side) {
          hall(94 * j, 0, 0.57)
          actor(j * 87, 69, j > 0, 1, 0)
        }
      } else {
        for (let j of side) {
          box(j * 103 - 47, -68, 94, 129, ink)
          box(j * 103 - 41, -62, 82, 107, '#59679c')
          actor(j * 103, 45, j > 0, 0, 1, 0, 1)
        }
        for (let i = -22; i <= 22; i++) {
          const h = 3 + 17 * Math.abs(sin(i + t * 3) * cos(i * 0.28))
          line(
            [
              [i * 2.4, -h],
              [i * 2.4, h],
            ],
            mint,
            2,
          )
        }
        if (n === 3) memories()
      }
      break
    case 'rivalry':
      if (n === 0) {
        hall(0, -10, 1)
        pair(33, 66, true)
        break
      }
      box(-152, -87, 304, 177, '#142045', 13)
      box(-145, -80, 290, 163, '#16705d')
      for (let j = -3; j <= 3; j++) box(j * 40 - 10, -80, 20, 163, '#ffffff0d')
      line(
        [
          [0, -80],
          [0, 83],
        ],
        cream,
        1,
      )
      c.strokeStyle = cream
      c.beginPath()
      c.arc(0, 0, 34, 0, 2 * PI)
      c.stroke()
      for (let j of side) {
        box(j * 131 - 12, -33, 24, 66, cream)
        box(j * 131 - 10, -31, 20, 62, '#447e7d')
      }
      if (n === 3 && !take.end) {
        pair(35, 64, true, 1)
        desk(34)
      } else {
        let move = curve((f - 1) / 0.94)
        place(-70 + 201 * move, 16 - 40 * sin(move * PI), 1, move * 6, () => {
          dot(0, 0, 13, cream)
          path('M0 -7L7 -2L4 6H-4L-7 -2Z', ink)
        })
        box(-99, -77, 198, 38, ink)
        label(
          z > 0.32
            ? String(year)
                .split('')
                .join(' ')
                .replace(/^(\d \d) /, '$1 : ')
            : n === 1
              ? c.canvas.dataset.versus || 'P1 VS P2'
              : '5   —   0',
          0,
          -50,
          23,
          gold,
        )
        if (take.end)
          for (let j = -4; j <= 4; j++) glow(j * 37, -83, 36, '#fff8cdad')
      }
      break
    case 'paths':
      if (take.end) {
        hall(0, -8, 0.77)
        for (let j of side)
          line(
            Array.from({ length: 41 }, (_, i) => [
              j * 126 * (1 - i / 40),
              80 - i * 2 + 14 * sin(i * 0.17),
            ]),
            gold,
            3,
          )
        label(year, 0, 57, 39)
      } else if (n === 4) memories()
      else if (n === 2) {
        pair(70, 65, true)
        desk(18)
        box(-38, -23, 76, 42, ink)
        box(-31, -17, 62, 27, mint)
        dot(0, -75, 13, gold)
      } else {
        if (n < 2) hall(0, -20, 0.9)
        if (n === 1)
          line(
            [
              [0, -100],
              [0, 100],
            ],
            cream,
            2,
          )
        pair(n === 1 ? 100 : 36, 62, true)
        if (n === 3)
          for (let j of side)
            for (let i = 0; i < 7; i++) {
              const a = take.push
              place(
                j * 110 * a,
                i * 25 - 80 + 130 * a * a,
                1 - a,
                j * a * 2,
                () => path('M-5 -10H5L2 9Z', cream),
              )
            }
        if (n === 3) chat()
        if (n === 5) glow(0, -26, 111, '#ffb25b99')
      }
      break
    case 'globe':
      if (n === 3 || take.end) {
        const spin =
          c.canvas.dataset.spin &&
          !matchMedia('(prefers-reduced-motion: reduce)').matches
            ? curve((performance.now() - Number(c.canvas.dataset.spin)) / 1100)
            : 0
        place(0, 0, 1, spin * 2 * PI, globe)
      } else if (n === 2) {
        pair(52, 55)
        label('เดี๋ยวนะ!?', 0, -55, 28 + 7 * sin(PI * take.push))
      } else if (n === 4) {
        box(-133, -76, 266, 161, cream)
        hall(-60, 18, 0.68)
        place(60, 15, 0.68, 0, () => pair(30, 0))
        line(
          [
            [0, -71],
            [0, 79],
          ],
          ink,
          1,
        )
      } else {
        hall(0, -16, 0.91)
        pair(57, 69)
        if (n) desk(23)
      }
      break
    case 'toast':
      if (n === 0) {
        hall(0, -5, 0.78)
        pair(77, 70)
        actor(0, 70, true, 0, 1)
      } else if (n === 2 || take.end) {
        let hit = take.end ? curve(z * 3) : curve((f - 1.5) * 2)
        for (let j of side) drink(j, hit)
        if (hit > 0.8) star(0, -32, 19)
        if (take.end)
          for (let i = 0; i < 19; i++)
            star(130 * sin(i * 7) * z, -25 + 70 * cos(i * 7) * z, 3)
        else label('แดกเหล้าครับ', 0, 75, 24)
      } else {
        pair(n === 1 ? 45 : 90, 62, false, 1)
        if (n !== 1) desk(27)
        if (n === 3) {
          chat()
          label(
            String((20 + (Math.floor(t * 2) % 7)) % 24).padStart(2, '0') +
              ':00',
            0,
            -79,
            21,
          )
        }
        if (n === 4) {
          drink(1, 0.95)
          place(18, 5, 0.14, 0, () => pair(33, 50))
        }
        if (n === 5)
          for (let i = 0; i < 12; i++) {
            const h = 30 + 20 * sin(i * 17)
            box(i * 23 - 142, -88 - h / 2, 20, h, '#372039')
            for (let j = 0; j < 3; j++)
              dot(i * 23 - 134, -87 - h / 2 + j * 6, 1.4, gold)
          }
      }
      break
    case 'award':
      if (take.end) {
        place(0, -24, 1, beat * PI * 2, () => {
          path('M-42 81L-25 12H25L42 81L0 68Z', rose)
          dot(0, 0, 55, gold)
          dot(0, 0, 48, '#b26a28')
          star(0, -13, 19)
          label(z > 0.5 ? year : year - 1, 0, 23, 22)
        })
        label('ACHIEVEMENT UNLOCKED', 0, -91, 12, gold)
        label('นักยุเพื่อนยอดเยี่ยมแห่งปี', 0, 91, 17)
      } else if (n === 2) {
        box(-152, -99, 304, 202, ink, 14)
        ;['กินเหล้า', 'ยุเพื่อนกินเหล้า', 'เม้ามอย', 'แก้วสุดท้ายจริง ๆ'].forEach(
          (s, i) => {
            const y = i * 39 - 76
            label(s, -55, y, 13)
            label([100, 999, 100, 0][i] + '/100', 92, y, 14, gold)
            box(-130, y + 7, 260, 7, '#44364e')
            if (i !== 3)
              box(
                -130,
                y + 7,
                (i === 1 ? 278 : 248) * curve((f - 1.45) * 3),
                7,
                i === 1 ? rose : mint,
              )
          },
        )
        label('SYSTEM ERROR — ไม่พบความสามารถนี้', 0, 86, 13, rose)
      } else if (n === 4) memories()
      else {
        pair(73, 65)
        desk(22)
        if (n === 1) {
          box(-38, -51, 76, 70, cream)
          label('MENU', 0, -12, 17, ink)
        }
        if (n === 3) {
          chat()
          if (sin(PI * take.push) > 0.1)
            path('M0 -66C-22 -82 0 -89 0 -78C9 -94 22 -81 0 -66', rose)
        }
      }
      break
  }
  c.restore()
}

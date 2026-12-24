import { year } from './config.js'

export const chapters = {
  wave: ['#143151', '#448fbd', '#ffcf95', '#314663'],
  recruit: ['#111429', '#334f49', '#b1e957', '#151e35'],
  hoops: ['#0d1935', '#254c76', '#ff8c45', '#212645'],
  evolution: ['#123246', '#30726e', '#ffad66', '#154039'],
  palms: ['#14243e', '#425b7a', '#ffce8a', '#2b3c59'],
  visor: ['#061719', '#164337', '#70b98f', '#182f39'],
  pickup: ['#121f46', '#295278', '#fc9864', '#2d3155'],
}
const { sin, cos, PI } = Math
export function playChapter({
  c,
  t,
  motif,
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
  place,
  box,
  label,
  pair,
  hall,
  desk,
  chat,
}) {
  const f = take.frame,
    n = Math.round(f),
    end = take.end,
    sw = sin(PI * take.push),
    gold = '#ffd382',
    lime = '#bdff77',
    cyan = '#8ef4ff',
    orange = '#ff8c44'
  const action = c.canvas.action || {},
    elapsed = action.still ? 5 : (performance.now() - action.at) / 1000,
    phase = action.at ? curve(elapsed) : 0
  const slide = action.level ?? 0.5,
    bounce = sin(z * PI)
  const motion = {
    wave: [34, 0, 0.07],
    recruit: [0, -10, 0.27],
    hoops: [-38, 8, 0.2],
    evolution: [19, 6, 0.13],
    palms: [0, 12, 0.09],
    visor: [0, 0, 0.36],
    pickup: [-23, -5, 0.11],
  }[motif]
  c.save()
  const scale = 0.93 * (1 + motion[2] * sw)
  c.translate(motion[0] * sw, motion[1] * sw)
  c.scale(scale, scale)
  function person(x, y, wave = 0, female = false, flip = false) {
    place(x, y, 1, 0, () => {
      if (flip) c.scale(-1, 1)
      actor(0, 0, female, sw, 0)
      if (wave)
        line(
          [
            [female ? -10 : 10, -43],
            [female ? -18 : 18, -54],
            [(female ? -23 : 23) + sin(t * 7) * 6, -71],
          ],
          ink,
          5,
        )
    })
  }
  function ball(x, y, r, soccer = false) {
    place(x, y, r / 20, t + f * 4, () => {
      dot(0, 0, 20, soccer ? cream : orange)
      if (soccer)
        path(
          'M0 -10L10 -3L6 9H-6L-10 -3Z M-5 -20H5L0 -16Z M-19 5L-14 8L-12 16Z M19 5L14 8L12 16Z',
          ink,
        )
      else
        path(
          'M-20 0H20M0 -20V20M-13 -15Q-3 0 -13 15M13 -15Q3 0 13 15',
          null,
          ink,
          2,
        )
      dot(-7, -8, 4, '#ffffff80', 2)
    })
  }
  function court(progress) {
    line(
      [
        [-152, 63],
        [150, 63],
        [150, -86],
      ],
      cream,
      4,
    )
    box(138, -100, 10, 70, cyan)
    for (let j = 0; j < 5; j++)
      line(
        [
          [90 + j * 11, -49],
          [97 + j * 7, -23],
        ],
        cream,
        1,
      )
    line(
      [
        [87, -50],
        [139, -50],
      ],
      orange,
      5,
    )
    path('M-152 63H150L175 101H-175Z','#d88d5e75')
    for(let x=-130;x<150;x+=26)line([[x,63],[x*1.15,100]],'#facb9866',1)
    dot(-79,65,30,'#13173277',4)
    actor(-77, 62 - 24 * sin(progress * PI), false, 0, 1, 1)
    const q = Math.min(1, progress * 1.25)
    ball(
      -56 + 169 * q,
      6 - 56 * q - 72 * sin(PI * q) + Math.max(0, progress - 0.8) * 290,
      12,
    )
    if (progress > 0.8) star(112, -46, 12)
  }
  function gym(level) {
    place(0, 71, 1.7, 0, () => {
      actor(0, 0, false, 0, 0)
      for (let j of [-1, 1]) {
        dot(j * 10, -49, 4 + 7 * level, ink)
        line(
          [
            [j * 10, -49],
            [j * 23, -39],
            [j * 28, -55],
          ],
          ink,
          5 + level * 5,
        )
        line(
          [
            [j * 24, -57],
            [j * 33, -54],
          ],
          cream,
          2,
        )
        for (let k of [24, 33]) box(j * k - 2, -61, 4, 11, ink)
      }
      dot(0, -68, 10, ink, 9)
      if (level > 0.1)
        path(
          'M-10 -69L-12 ' +
            (-69 - 12 * level) +
            'L-4 -74L1 ' +
            (-75 - 11 * level) +
            'L4 -75L12 ' +
            (-74 - 6 * level) +
            'L8 -68Z',
          ink,
        )
      else star(6, -74, 5)
    })
    if (level >= 0.99) {
      path(
        'M-111 -98L-80 -41H-105L-69 16M106 -98L82 -40H99L66 12',
        null,
        gold,
        4,
      )
      label('EVOLUTION COMPLETE', 0, 96, 15)
    }
  }
  function scan() {
    box(-95, -82, 190, 154, ink, 24)
    dot(0, -17, 45, '#384658')
    for (let j of [-1, 1])
      dot(
        j * 16,
        -19,
        6,
        motif === 'visor' ? lime : gold,
        Math.sin(t * 3) > 0.96 ? 1 : 5,
      )
    line(
      [
        [-9, 5],
        [9, 5],
      ],
      cream,
      2,
    )
    if (action.at) {
      let y = -75 + 136 * phase
      line(
        [
          [-104, y],
          [104, y],
        ],
        lime,
        3,
      )
      glow(0, y, 57, '#aaff6088')
    }
  }
  function hands(join) {
    for (let j of [-1, 1])
      place(j * 78 * (1 - join), 0, 1, 0, () => {
        c.scale(j, 1)
        path(
          'M153 9L60 -14L35 -25L2 -26L-29 -4Q-31 5 -21 6L1 -4L-13 10L12 31L43 23L153 61Z',
          j > 0 ? '#f79c75' : '#ffe2ae',
          ink,
          2,
        )
        path('M155 0L69 -25L54 37L155 74Z', j > 0 ? ink : '#32609d')
        for (let i = 0; i < 4; i++)
          line(
            [
              [i * 7 - 12, 4 + i * 4],
              [i * 7 - 20, 16 + i * 4],
            ],
            '#c37869',
            6,
          )
      })
    star(0, -26, 6 + 12 * join)
  }
  function road(speed) {
    path('M-22 -37H22L153 96H-153Z', '#212039')
    for (let j of [-1, 1]) {
      line(
        [
          [j * 22, -37],
          [j * 153, 96],
        ],
        gold,
        2,
      )
      for (let i = 0; i < 6; i++) {
        const q = (((i + t * speed) % 6) / 6) ** 2
        const x = j * (29 + 135 * q),
          y = -37 + 135 * q
        line(
          [
            [x, y],
            [x, y - 24 - 65 * q],
            [x - j * (7 + 13 * q), y - 24 - 65 * q],
          ],
          ink,
          3,
        )
        glow(x - j * (7 + 13 * q), y - 24 - 65 * q, 17, gold)
        if (j === 1)
          line(
            [
              [0, y],
              [0, y + 2 + 11 * q],
            ],
            cream,
            2,
          )
      }
    }
  }
  function truck(x, y, size) {
    dot(x,y+13*size,128*size,'#13173277',9*size)
    place(x, y, size, 0, () => {
      path(
        'M-110 -42H-22L-12 -76H40L68 -42L103 -34L112 -6H-109Z',
        '#5898b9',
        ink,
        3,
      )
      path('M-5 -69H36L57 -43H-11Z', ink)
      box(-105, -34, 206, 4, cyan)
      for (let j of [-1, 1]) {
        dot(68 * j, -6, 20, ink)
        dot(68 * j, -6, 10, cream)
        dot(68 * j, -6, 6, '#365574')
      }
      glow(106, -22, 30, gold)
      glow(-108, -24, 20, '#ff6353')
    })
  }
  switch (motif) {
    case 'wave':
    case 'recruit': {
      const matt = motif === 'recruit'
      if (end) {
        if (matt) {
          box(-103, -53, 206, 11, ink)
          box(-100, -50, 200 * z, 5, lime)
          label('EXP ' + Math.round(z * 100) + '%', 0, -64, 16, lime)
          glow(0, 12, 120 * z + 1, '#ffbe6599')
          actor(0, 52, false, 0, 0)
          label('NEW VERSION UNLOCKED', 0, 81, 16)
        } else {
          hall(0, -10, 0.8)
          pair(44, 61)
          for (let j of [-1, 1]) {
            person(j * 44, 61, true, j > 0)
            c.strokeStyle = j > 0 ? gold : cyan
            c.lineWidth = 3
            c.beginPath()
            c.arc(j * 26, 2, 140 * z, 0, PI * 2)
            c.stroke()
          }
          label('HELLO', 0, 94, 22)
        }
      } else if (n === 0) {
        hall(0, -15, 0.9)
        pair(50, 70, matt)
        if (!matt) {
          desk(33)
          box(-24, 2, 48, 30, ink)
        } else label('YEAR 01', 0, 94, 19)
      } else if (n === 1) {
        box(-85, -68, 170, 136, cream)
        box(-85, -68, 170, 28, orange)
        label('YEAR 0' + (1 + (Math.floor(t * 3) % 2)), 0, 14, 32, ink)
        if (matt) label('MEMORY NOT FOUND', 0, 94, 16)
      } else if (n === 2) {
        const running = action.choice === 1
        const far=matt?-94:98
        hall(0,-19,.63)
        path('M-115 -17H115L176 76Q0 98 -176 76Z',linear(-17,90,'#7c90a2','#39445d'))
        for (const y of [0,28,63]) line([[-115-y*.6,y],[115+y*.6,y]],'#ffffff3b',1)
        dot(far,matt?69:1,20,'#1d1f4588',4)
        place(far,matt?69:1,matt?1.3:.57,0,()=>person(0,0))
        for (let j of [-1,1]) dot(j*50,65,26,'#1d1f4588',5)
        person(-57 + (running ? 42 * phase : 0), 65, true)
        person(46, 65, !running, true)
        if (running) { box(-98,-108,196,32,ink);label(action.message, 0, -84, 19, gold) }
      } else if (matt && n === 3) gym(0.65 + 0.3 * sin(t * 4))
      else if (matt && n === 4) {
        scan()
        label(
          phase === 1 ? 'ACCESS GRANTED' : 'CLASSIFIED MISSION',
          0,
          95,
          17,
          gold,
        )
      } else {
        pair(44, 62)
        if (n === 3) {
          label('?', 0, -53, 56)
          star(32, -42, 10)
        } else if (n === 4) chat()
        else glow(0, -25, 117, '#ffc085aa')
      }
      break
    }
    case 'hoops':
      if (end) {
        court(curve(z * 1.7))
        label(
          z > 0.7
            ? 'WHAT A SHOT!'
            : String(year).slice(0, 2) +
                ' : ' +
                (Number(String(year).slice(-2)) - (z > 0.47 ? 0 : 3)),
          0,
          92,
          22,
          gold,
        )
      } else if (n === 0) {
        for (let i = 0; i < 8; i++)
          label('NUT', sin(i + t) * 105, i * 26 - 93, 15, '#ffffff69')
        label(action.title, 0, 6, 32)
      } else if (n < 3) {
        court(n === 1 ? 0 : curve(take.push))
        person(-128, 64)
        if (n === 2) label('???', -128, -28, 19, gold)
      } else if (n === 5) {
        court(0)
        label('00:01', 0, -69, 25, gold)
      } else {
        hall(0, -5, 0.85)
        person(-52, 62, true)
        person(52, 62, true, false, true)
        if (n === 4) label('YEAR 01   →   03', 0, 95, 16)
      }
      break
    case 'evolution':
      if (end && action.at) gym(0)
      else if (end) {
        pair(84, 60, true)
        ball(76 * (1 - z), 48 - 106 * z, 13 + 22 * z, true)
        glow(0, -58, 109 * z + 1, '#ffd279ba')
      } else if (n === 0 || n === 1) gym(n ? slide : 0)
      else if (n === 5) {
        gym(0.85)
        for (let i = 0; i < 5; i++) box(-49 + i * 2, -101 + i * 5, 98, 4, cream)
      } else {
        pair(82, 63, true)
        ball(n === 2 ? 68 : 70 * sin(t * 2), 56, 10, true)
        if (n === 4) label('YEAR 01   →   03', 0, -52, 19)
      }
      break
    case 'palms':
      if (end) {
        if (z < 0.57) hands(curve(z * 3))
        else {
          glow(0, -22, 134, '#ffce87')
          pair(28, 59, true)
        }
      } else if (n === 1 || n === 5) {
        hands(n === 1 ? curve(take.push) : 0)
        if (n === 5) label('ไงเพื่อน ขอมือหน่อยดิ', 0, -63, 22)
      } else if (n === 2) {
        hall(0, -15, 0.82)
        glow(0, 0, 55, gold)
        star(0, 0, 6)
      } else if (n === 3) gym(0.84)
      else {
        hall(0, -13, 0.91)
        pair(32, 65, true)
      }
      break
    case 'visor':
      if (end) {
        for (let i = 0; i < 12; i++) {
          let r = 8 + ((i * 13 + 170 * z) % 152)
          c.strokeStyle = lime
          c.strokeRect(-r, -r * 0.6, 2 * r, 1.2 * r)
        }
        if (z > 0.55) {
          hall(0, 12, 0.8)
          label('MISSION COMPLETE', 0, 62, 20, gold)
        }
      } else if (n === 2 || n === 3) {
        scan()
        if (n === 3) {
          box(-67, -44, 134, 49, cyan, 16)
          box(-58, -38, 116, 36, '#253459', 13)
        }
      } else if (n === 4) {
        for (let j of [-1, 1]) person(j * 98, 68, true)
        person(0, 68)
        box(-58, 6 - 80 * phase, 116, 55, '#275256')
        label('VR', 0, 42 - 80 * phase, 23, lime)
      } else if (n === 5) {
        desk(27)
        pair(65, 65, true)
        person(0, 69)
      } else {
        desk(42)
        box(-82, -74, 164, 114, ink)
        for (let i = 0; i < 6; i++)
          box(-67, -62 + i * 14, 68 + 34 * sin(i + t), 4, lime)
        label(n ? 'TACTICAL' : 'GAME UNIT', 0, 32, 14)
      }
      break
    case 'pickup':
      if (end) {
        road(2)
        if (z < 0.62) {
          for (let i = 0; i < 6; i++) {
            const r = 15 + ((i + z * 10) % 6) * 29
            c.strokeStyle = '#ffbe6690'
            c.lineWidth = 4
            c.beginPath()
            c.arc(0, -12, r, PI, PI * 2)
            c.stroke()
          }
          path('M-164 57Q0 31 164 57L172 112H-172Z', ink)
          dot(0, 88, 48, '#60708b')
          dot(0, 88, 40, ink)
          line(
            [
              [-43, 77],
              [0, 92],
              [43, 77],
            ],
            cream,
            4,
          )
          box(-40, -102, 80, 27, ink)
          label(z > 0.35 ? '00:00' : '23:59', 0, -82, 17)
        } else {
          for (let i = -5; i <= 5; i++) {
            const h = 17 + 29 * Math.abs(sin(i * 12))
            box(i * 29 - 13, -32 - h, 26, h, ink)
            for (let j = 0; j < 3; j++)
              box(i * 29 - 9 + j * 7, -28 - h, 4, 6, gold)
          }
          for (const j of [-1, 1])
            line(
              [
                [j * 23, 16],
                [j * 44, 62],
                [j * 89, 103],
              ],
              '#ff5b50',
              4,
            )
          truck(0, 30, 0.48 - 0.14 * z)
          label(year, 0, -58, 36, gold)
        }
        glow(0, -36, 130 * bounce + 1, '#ffcd8677')
      } else if (n === 0) {
        hall(0, -8, 0.8)
        pair(59, 66, true)
        person(0, 65)
      } else if (n === 1) {
        court((sin(t * 2) + 1) / 2)
        person(39, 63, true)
      } else if (n === 2) {
        const q = curve(take.push)
        truck(14, 36, q)
        if (q < 0.95)
          ball(-54, 30 - 53 * sin(q * PI), 20 + 19 * sin(q * PI), false)
      } else if (n === 3) {
        road(0.7)
        truck(0, 48, 0.87)
      } else {
        hall(77, -21, 0.76)
        truck(-56, 43, 0.69)
        person(80, 66, true)
        label(year + ' ↑', -80, -50, 20, gold)
      }
  }
  c.restore()
}

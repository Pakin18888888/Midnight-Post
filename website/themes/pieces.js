import { tile } from '../components/puzzle.js'
import {
  T,
  mesh,
  group,
  print,
  photo,
  seeded,
  ink,
} from '../components/studio.js'
export function create({ root, image, settings: p, cam, year, low }) {
  const rng = seeded(p.seed),
    board = group(root),
    pieces = [],
    photos = []
  const art = (ending) =>
    print(1050, 700, (c, w, h) => {
      c.drawImage(image, 0, 0, w, h)
      if (ending) {
        c.fillStyle = '#fff7c4'
        c.textAlign = 'center'
        c.font = 'italic 470px "Instrument Serif"'
        c.fillText(year, w / 2, 500)
      }
    })
  const front = art(false),
    gold = ink(0xe5d6b7)
  for (let i = 0; i < 6; i++) {
    const x = i % 3,
      y = Math.floor(i / 3),
      g = tile(x, y, 3, 2, low)
    const m = mesh(board, g, [front, gold], x - 1, y - 0.5)
    const lines = new T.LineSegments(
      new T.EdgesGeometry(g),
      new T.LineBasicMaterial({
        color: 0x193854,
        transparent: true,
        opacity: 0.55,
      }),
    )
    m.add(lines)
    pieces.push(m)
  }
  board.scale.setScalar(1.36)
  board.rotation.z = -0.13
  for (let i = 0; i < 2; i++) {
    const f = photo(root, image, 2.48)
    photos.push(f)
    f.position.set(i ? 1 : -1, i ? 0.45 : -0.55, -0.52 - i * 0.2)
    f.rotation.z = i ? -0.24 : 0.22
  }
  const last = pieces[5]
  last.position.set(1.25, 0.8, 0.25)
  last.rotation.z = 0.2
  const cuts = []
  if (p.motion === 2)
    for (let sign of [-1, 1]) {
      const edge = new T.Shape()
      edge.moveTo(0, -3)
      for (let k = 0; k <= 35; k++) edge.lineTo(rng() * 0.25, -3 + (k * 6) / 35)
      edge.lineTo(sign * 6, 3)
      edge.lineTo(sign * 6, -3)
      edge.closePath()
      cuts.push(
        mesh(
          root,
          new T.ShapeGeometry(edge),
          ink(sign < 0 ? 0xeae5da : 0x8dbddb),
          0,
          0,
          2.3,
        ),
      )
    }
  function enter(tl) {
    cuts.forEach((o, i) =>
      tl.to(
        o.position,
        {
          x: i ? 7 : -7,
          y: i ? 0.52 : -0.54,
          duration: 1.37,
          ease: 'steps(16)',
        },
        0.2,
      ),
    )
    if (p.path === 0) tl.from(cam.rotation, { z: -0.42, duration: 1.46 }, 0)
    if (p.path === 1)
      tl.from(
        board.rotation,
        { x: -1.41, duration: 1.38, ease: 'steps(12)' },
        0,
      )
    const start = p.motion === 1 ? 0.75 : 0
    if (p.motion === 1) {
      tl.from(
        photos[0].position,
        { x: -6, y: 2, duration: 0.44, ease: 'steps(7)' },
        0,
      ).from(
        photos[1].position,
        { y: -5, duration: 0.37, ease: 'steps(6)' },
        0.35,
      )
    } else if (p.motion === 2) {
      tl.from(
        board.rotation,
        { y: -1.58, z: 0.9, duration: 0.85, ease: 'power4.out' },
        0,
      ).from(board.position, { z: 5.3, y: -2, duration: 1 }, 0)
    }
    pieces.forEach((m, i) => {
      const order =
        p.motion === 2 ? [4, 0, 5, 1, 3, 2][i] : p.motion === 1 ? 5 - i : i
      tl.from(
        m.position,
        {
          x: p.motion === 2 ? m.position.x : i % 2 ? 4 : -4,
          y: p.motion === 1 ? 5 : p.motion === 2 ? -4 : 2 * rng() - 1,
          z: p.motion === 0 ? 5 + i * 0.11 : 1,
          duration: 0.81,
          ease: 'steps(11)',
        },
        start + order * 0.135,
      ).from(
        m.rotation,
        {
          z: rng() * 2 - 1,
          y: i % 2 ? 1 : -1,
          duration: 0.73,
          ease: 'back.out(1.3)',
        },
        start + order * 0.135,
      )
    })
    if (p.motion !== 1)
      photos.forEach((o, i) =>
        tl.from(
          o.position,
          { x: 0, y: 0, z: -4, duration: 0.55, ease: 'steps(8)' },
          1.1 + i * 0.17,
        ),
      )
    if (p.path === 0)
      tl.from(
        cam.position,
        { z: 9, x: -1, duration: 1.7, ease: 'power3.out' },
        0,
      )
    if (p.path === 1)
      tl.from(
        cam.position,
        { y: 2, x: 0.8, duration: 1.9, ease: 'sine.inOut' },
        0,
      )
    if (p.path === 2)
      tl.from(cam.rotation, { z: 0.6, duration: 1.85, ease: 'power2.out' }, 0)
  }
  function turn(tl, n) {
    if (p.motion === 0) {
      tl.to(last.position, {
        x: 1,
        y: 0.5,
        z: 0,
        duration: 0.36,
        ease: 'back.out',
      })
        .to(last.rotation, { z: 0, duration: 0.36 }, 0)
        .to(board.rotation, { z: n % 2 ? 0 : -0.1, duration: 0.48 }, 0)
      return
    }
    const f = photos[n % 2]
    tl.to(f.position, { x: 2.7, z: 0.8, duration: 0.27, ease: 'steps(5)' })
      .to(f.position, { x: 0, y: 0, duration: 0.28, ease: 'steps(5)' })
      .to(f.position, { x: -2.6, duration: 0.25, delay: 0.24 })
      .to(f.position, {
        x: n % 2 ? 1 : -1,
        z: -0.6,
        y: n % 2 ? 0.45 : -0.55,
        duration: 0.32,
      })
    tl.to(
      board.rotation,
      { z: n % 2 ? 0.13 : -0.13, duration: 0.35, ease: 'back.out' },
      0,
    )
  }
  function finish(tl) {
    const nums = []
    if (p.end === 2) {
      for (const sign of [-1, 1]) {
        const hinge = group(root, 0, 0, 0.12)
        mesh(
          hinge,
          new T.BoxGeometry(2.33, 2.43, 0.025),
          ink(sign === 1 ? 0xfff0c8 : 0xeadbb7),
          sign * 1.165,
        )
        tl.from(
          hinge.rotation,
          { y: sign * 1.55, duration: 0.83, ease: 'sine.inOut' },
          0.55,
        )
        tl.from(hinge.position, { y: -4, duration: 0.62 }, 0.45)
      }
    }
    if (p.end === 1)
      tl.to(
        cam.position,
        { y: 0.44, z: 7.7, duration: 0.87, yoyo: true, repeat: 1 },
        0,
      )

    for (let i = 0; i < 4; i++) {
      const mat = print(360, 620, (c, w, h) => {
        c.font = '560px Anton'
        c.textAlign = 'center'
        c.fillStyle = '#fff'
        c.fillText(String(year)[i], 180, 555, 342)
        c.globalCompositeOperation = 'source-in'
        c.drawImage(image, -i * 320, 0, 1320, h)
        c.globalCompositeOperation = 'source-over'
        c.strokeStyle = '#fff3bc'
        c.lineWidth = 3
        c.strokeText(String(year)[i], 180, 555, 342)
      })
      const num = mesh(
        root,
        new T.PlaneGeometry(1.07, 1.88, 12, 1),
        mat,
        (i - 1.5) * 1.06,
        0,
        0.31,
      )
      nums.push(num)
      if (p.end === 1) {
        mesh(
          num,
          new T.BoxGeometry(1.045, 2.15, 0.03),
          ink(0xfff7e6),
          0,
          -0.09,
          -0.04,
        )
        num.rotation.z = i % 2 ? -0.078 : 0.045
      }
    }
    pieces.forEach((m, i) => {
      const x = ((i % 3) - 1) * 4.7,
        y = i < 3 ? -3.6 : 3.6
      if (p.end === 2)
        tl.to(m.rotation, { y: i % 2 ? 1.57 : -1.57, duration: 0.6 }, i * 0.057)
      tl.to(
        m.position,
        { x, y, z: 1.9, duration: 0.65, ease: 'power3.in' },
        0.14 + i * 0.043,
      )
    })
    photos.forEach((o, i) =>
      tl.to(
        o.position,
        { x: i ? 6 : -6, y: p.end === 1 ? 2 : 0, duration: 0.92 },
        0.14,
      ),
    )
    nums.forEach((o, i) => {
      tl.from(
        o.position,
        {
          x: (i - 1.5) * 3,
          y: p.end === 1 ? 4 : i % 2 ? 3 : -3,
          z: p.end === 0 ? 3 : 0,
          duration: 0.83,
          ease: p.end === 1 ? 'steps(10)' : 'back.out(1.15)',
        },
        0.56 + i * 0.11,
      ).from(
        o.rotation,
        {
          y: p.end === 2 ? 1.57 : 0,
          z: p.end === 1 ? -0.58 : 0.28,
          duration: 0.78,
        },
        0.56 + i * 0.11,
      )
    })
    tl.to(cam.rotation, { z: 0, duration: 0.6 }, 0.6)
  }
  return { enter, turn, finish }
}

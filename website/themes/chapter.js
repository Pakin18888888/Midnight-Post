import { sender } from '../config.js'
import {
  T,
  mesh,
  box,
  group,
  print,
  plane,
  caption,
  photo,
} from '../components/studio.js'
export function create({ root, image, cam, settings: p, row, year }) {
  const book = group(root),
    cover = group(book, 0, 0, 0.175),
    size = 2.04
  const cloth = new T.MeshStandardMaterial({ color: 0x154732, roughness: 0.78 })
  box(book, size, 2.93, 0.11, cloth, size / 2, 0, -0.14)
  box(book, 0.15, 2.93, 0.38, cloth, 0, 0, 0)
  box(book, 1.98, 2.81, 0.23, 0xead9b6, 1, 0, 0.015)
  for (let i = 0; i < 4; i++)
    box(book, 0.165, 0.035, 0.39, 0xd5ba72, 0, [-1.28, -1, 1, 1.28][i], 0)
  box(cover, size, 2.93, 0.096, cloth, size / 2)
  const title = print(640, 895, (c, w, h) => {
    c.strokeStyle = c.fillStyle = '#efd397'
    c.lineWidth = 3
    c.strokeRect(29, 29, w - 58, h - 58)
    c.strokeRect(40, 40, w - 80, h - 80)
    c.textAlign = 'center'
    c.font = 'italic 118px "Instrument Serif"'
    c.fillText('A New', 320, 302)
    c.fillText('Chapter', 320, 410)
    c.font = '56px "Instrument Serif"'
    c.fillText('—  ' + year + '  —', 320, 529)
    c.font = '42px "Noto Serif Thai"'
    c.fillText(row.displayName, 320, 746, 500)
  })
  plane(cover, 1.99, 2.86, title, 1.02, 0, 0.05)
  box(cover, 1.97, 2.78, 0.025, 0xefe1c2, 1.01, 0, -0.06)
  const page = mesh(
    book,
    new T.PlaneGeometry(1.93, 2.74, 34, 4),
    new T.MeshStandardMaterial({ color: 0xffefd4, side: T.DoubleSide }),
    0,
    0,
    0.14,
  )
  const a = page.geometry.attributes.position,
    flat = a.array.slice(),
    bend = { u: 0 }
  function curl() {
    const { u } = bend
    for (let i = 0; i < a.count; i++) {
      const s = flat[i * 3] / 1.93 + 0.5,
        theta = Math.PI * u - 0.58 * Math.sin(Math.PI * u) * s
      a.setXYZ(
        i,
        s * 1.93 * Math.cos(theta),
        flat[i * 3 + 1],
        s * 1.93 * Math.sin(theta) + 0.064 * Math.sin(s * Math.PI),
      )
    }
    a.needsUpdate = true
    page.geometry.computeVertexNormals()
  }
  curl()
  const leaf = group(book, 1, 0, 0.137),
    cards = []
  const paper = print(600, 860, (c, w, h) => {
    c.fillStyle = '#fff1d1'
    c.fillRect(0, 0, w, h)
    c.strokeStyle = '#cab99a'
    for (let i = 0; i < 15; i++) {
      c.beginPath()
      c.moveTo(50, 80 + i * 50)
      c.lineTo(550, 80 + i * 50)
      c.stroke()
    }
  })
  plane(leaf, 1.96, 2.78, paper)
  const notes = row.letter.slice(0, 4).map((line, i) => {
    const m = print(580, 780, (c, w, h) => {
      c.fillStyle = '#413a28'
      c.font = 'italic 66px "Instrument Serif"'
      c.fillText('0' + (i + 1), 54, 95)
      c.font = '31px "Noto Serif Thai"'
      let text = '',
        y = 206
      for (const { segment } of new Intl.Segmenter('th').segment(line)) {
        if (c.measureText(text + segment).width > 473) {
          c.fillText(text, 52, y)
          text = ''
          y += 52
        }
        text += segment
      }
      c.fillText(text, 52, y)
    })
    const note = plane(leaf, 1.86, 2.52, m, 0, 0, 0.004)
    note.visible = i === 0
    return note
  })
  const printPhoto = photo(book, image, 1.52)
  printPhoto.position.set(-1, 0, 0.32)
  printPhoto.rotation.z = 0.09
  for (let i = 0; i < 2; i++) {
    const card = group(root, i ? 1.94 : -2.15, i ? 1.42 : 1, -0.63)
    card.rotation.z = i ? -0.43 : 0.58
    plane(card, 0.7, 0.94, paper)
    cards.push(card)
  }
  book.rotation.set(-0.53, 0.15, -0.13)
  book.position.x = -1
  function flip(tl, at, d = 1.1) {
    tl.fromTo(
      bend,
      { u: 0 },
      {
        u: 1,
        duration: d,
        ease: 'power2.inOut',
        onUpdate: curl,
        immediateRender: false,
      },
      at,
    )
  }
  function enter(tl) {
    if (p.motion === 0)
      tl.from(
        book.rotation,
        { z: -1.1, y: -1.47, duration: 1.1, ease: 'power3.out' },
        0,
      )
    if (p.motion === 1)
      cards.forEach((c, i) =>
        tl.to(
          c.rotation,
          {
            x: 0.32,
            y: 0.26,
            z: i ? -0.23 : 0.28,
            duration: 0.84,
            yoyo: true,
            repeat: 1,
          },
          1.25 + i * 0.2,
        ),
      )
    if (p.motion === 2)
      tl.fromTo(
        printPhoto.rotation,
        { y: -1.52 },
        { y: 0, duration: 1.36 },
        1.96,
      )
    const openAt = [0.25, 0.95, 0.65][p.motion]
    if (p.motion === 2) tl.from(cover.rotation, { x: -1.4, duration: 0.6 }, 0)
    tl.to(
      cover.rotation,
      { y: -3.12, duration: 1.18, ease: 'sine.inOut' },
      openAt,
    )
      .to(book.position, { x: 0, duration: 1.3 }, openAt)
      .to(book.rotation, { x: -0.16, y: 0, duration: 1.35 }, openAt)
    flip(tl, openAt + 0.56)
    if (p.motion === 2) {
      const mask = notes[0].material.map
      tl.fromTo(
        mask.repeat,
        { y: 0.01 },
        { y: 1, duration: 1.15, ease: 'steps(18)' },
        openAt + 1.07,
      ).fromTo(
        notes[0].scale,
        { y: 0.01 },
        { y: 1, duration: 1.15, ease: 'steps(18)' },
        openAt + 1.07,
      )
    }
    tl.fromTo(
      printPhoto.scale,
      { x: 0.001, y: 0.001 },
      { x: 1, y: 1, duration: 0.56, ease: 'power2.out' },
      openAt + 1.28,
    ).from(
      printPhoto.position,
      { x: 0.7, z: 1.35, duration: 0.68 },
      openAt + 1.28,
    )
    cards.forEach((c, i) => {
      const t = p.motion === 1 ? 0.25 * i : openAt + 1 + i * 0.26
      tl.from(
        c.position,
        {
          x: p.motion === 1 ? (i ? 4 : -4) : 0,
          y: p.motion === 1 ? 3 : 0,
          z: 1,
          duration: 1.05,
          ease: 'sine.out',
        },
        t,
      )
        .from(c.rotation, { y: 2, z: i ? 1 : -1, duration: 1 }, t)
        .from(c.scale, { x: 0, y: 0, duration: 0.4 }, t)
    })
    if (p.path === 0)
      tl.from(
        cam.position,
        { y: -2.1, z: 8.9, duration: 2.2, ease: 'sine.inOut' },
        0,
      )
    if (p.path === 1)
      tl.from(
        cam.position,
        { x: -3, z: 10, duration: 2.7, ease: 'power2.inOut' },
        0,
      )
    if (p.path === 2)
      tl.from(cam.position, { x: 0.7, y: 0.35, z: 5.45, duration: 2 }, 0.1)
  }
  function turn(tl, n) {
    if (p.motion === 0)
      tl.to(
        cam.position,
        { x: -0.78, z: 4.25, duration: 0.82, ease: 'sine.inOut' },
        0,
      ).to(cam.position, { x: 0, z: 7, duration: 0.89 }, 0.87)
    if (p.motion === 1)
      tl.to(
        cards[n % 2].position,
        { x: 0.2, y: 0, z: 2, duration: 0.66, yoyo: true, repeat: 1 },
        0,
      )
    flip(tl, 0, 0.94)
    tl.call(
      () => notes.forEach((note, i) => (note.visible = i === n % notes.length)),
      [],
      0.36,
    )
    tl.fromTo(leaf.rotation, { y: -0.34 }, { y: 0, duration: 0.54 }, 0.4)
  }
  function finish(tl) {
    turn(tl, notes.length - 1)
    const card = group(root, 0, -4, 1)
    const m = print(860, 590, (c, w, h) => {
      c.fillStyle = '#fff5dc'
      c.fillRect(0, 0, w, h)
      c.fillStyle = '#164435'
      c.textAlign = 'center'
      c.font = 'italic 84px "Instrument Serif"'
      c.fillText('A New Chapter', 430, 136)
      c.font = '44px "Noto Serif Thai"'
      c.fillText(row.endingMessage, 430, 300, 770)
      c.font = '34px "Noto Serif Thai"'
      c.fillText(sender + '   ·   1 มกราคม ' + year, 430, 484)
    })
    plane(card, 3.5, 2.4, m)
    if (p.end === 1) {
      box(card, 3.6, 0.4, 0.03, 0xdec79d, 0, -1.15, 0.04)
      cards.forEach((c, i) =>
        tl.to(
          c.position,
          { x: 0, y: -0.65, z: 0.8, duration: 0.95 },
          0.8 + i * 0.19,
        ),
      )
    }
    if (p.end === 2)
      tl.to(
        cards.map((c) => c.position),
        { y: 4, duration: 1, stagger: 0.22 },
        0.1,
      )
    tl.to(book.rotation, { x: -1.54, duration: 0.88 }, 0.58)
      .to(book.position, { y: -4, z: 3, duration: 0.98 }, 0.65)
      .to(card.position, { y: 0, duration: 1.05, ease: 'power3.out' }, 1.03)
      .from(
        card.rotation,
        { x: p.end === 2 ? 0 : 1.42, z: p.end === 2 ? -0.28 : 0, duration: 1 },
        1.04,
      )
      .fromTo(
        m.map.repeat,
        { x: 0.001 },
        { x: 1, duration: 1.13, ease: 'steps(26)' },
        1.31,
      )
      .fromTo(
        card.scale,
        { x: 0.001 },
        { x: 1, duration: 1.13, ease: 'steps(26)' },
        1.31,
      )
      .fromTo(
        card.position,
        { x: -1.75 },
        { x: 0, duration: 1.13, ease: 'steps(26)' },
        1.31,
      )
  }
  return { enter, turn, finish }
}

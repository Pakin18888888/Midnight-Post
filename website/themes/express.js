import {
  T,
  mesh,
  box,
  plane,
  group,
  print,
  caption,
  ink,
  photo,
  seeded,
} from '../components/studio.js'
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js'
function combine(parent) {
  const groups = new Map()
  for (const m of parent.children)
    if (m.isMesh) {
      if (!groups.has(m.material)) groups.set(m.material, [])
      groups.get(m.material).push(m)
    }
  for (const [mat, items] of groups)
    if (items.length > 1) {
      const g = mergeGeometries(
        items.map((o) => {
          o.updateMatrix()
          return o.geometry.applyMatrix4(o.matrix)
        }),
      )
      if (!g) continue
      for (const m of items) {
        m.removeFromParent()
        m.geometry.dispose()
      }
      mesh(parent, g, mat)
    }
}
export function create({ root, cam, image, settings: p, year, low, row }) {
  const dark = new T.MeshStandardMaterial({ color: 0x0e1e37, metalness: 0.26 }),
    paint = new T.MeshStandardMaterial({ color: 0x1d4075 }),
    brass = new T.MeshStandardMaterial({ color: 0xd49e54 }),
    lit = ink(0xffdc98)
  const track = new T.CatmullRomCurve3(
    [
      [-11, -0.7, -3],
      [-5, -1.3, -1.7],
      [-1.6, -0.79, 0.1],
      [1, -0.46, 0.1],
      [4, 0.15, -0.9],
      [9, 0.24, -5],
    ].map((a) => new T.Vector3(...a)),
  )
  for (const z of [-0.22, 0.22]) {
    const rail = mesh(
      root,
      new T.TubeGeometry(track, 90, 0.034, 6, false),
      dark,
    )
    rail.position.z = z
  }
  const sleepers = new T.InstancedMesh(
    new T.BoxGeometry(0.095, 0.07, 0.68),
    dark,
    96,
  )
  const pos = new T.Object3D()
  for (let i = 0; i < 96; i++) {
    pos.position.copy(track.getPointAt(i / 96))
    pos.position.y -= 0.05
    pos.rotation.y = -Math.atan2(
      track.getTangentAt(i / 96).z,
      track.getTangentAt(i / 96).x,
    )
    pos.updateMatrix()
    sleepers.setMatrixAt(i, pos.matrix)
  }
  root.add(sleepers)
  const cars = []
  for (let i = 0; i < 4; i++) {
    const car = group(root)
    cars.push(car)
    box(car, 1.72, 0.15, 0.55, dark, 0, 0.23)
    for (let j = 0; j < 4; j++) {
      const x = j * 0.404 - 0.606
      mesh(
        car,
        new T.CylinderGeometry(0.144, 0.144, 0.59, 16),
        dark,
        x,
        0.143,
      ).rotation.x = Math.PI / 2
      mesh(
        car,
        new T.CylinderGeometry(0.078, 0.078, 0.6, 12),
        brass,
        x,
        0.143,
      ).rotation.x = Math.PI / 2
    }
    if (i === 0) {
      mesh(
        car,
        new T.CylinderGeometry(0.22, 0.22, 1.17, 24),
        paint,
        0.22,
        0.51,
      ).rotation.z = Math.PI / 2
      for (let x of [-0.22, 0.4, 0.78])
        mesh(
          car,
          new T.CylinderGeometry(0.23, 0.23, 0.038, 24),
          brass,
          x,
          0.51,
        ).rotation.z = Math.PI / 2
      box(car, 0.54, 0.57, 0.56, paint, -0.56, 0.57)
      box(car, 0.63, 0.065, 0.65, dark, -0.56, 0.88)
      box(car, 0.31, 0.26, 0.575, lit, -0.56, 0.64)
      mesh(
        car,
        new T.CylinderGeometry(0.135, 0.076, 0.3, 12),
        dark,
        0.52,
        0.824,
      )
      mesh(car, new T.SphereGeometry(0.103, 12, 8), lit, 0.813, 0.61, 0)
      box(car, 1.06, 0.035, 0.62, brass, 0.12, 0.18)
    } else {
      box(car, 1.69, 0.54, 0.52, paint, 0, 0.53)
      box(car, 1.75, 0.087, 0.59, dark, 0, 0.827)
      for (let y of [0.32, 0.73]) box(car, 1.7, 0.023, 0.54, brass, 0, y)
      for (let j = 0; j < 7; j++) {
        const x = (j - 3) * 0.224
        box(car, 0.173, 0.258, 0.54, brass, x, 0.557)
        box(car, 0.145, 0.227, 0.552, lit, x, 0.56)
      }
    }
    combine(car)
  }
  const rng = seeded(p.seed)
  const dial = print(768, 768, (c, w) => {
    c.translate(384, 384)
    const grad = c.createRadialGradient(0, -70, 10, 0, 0, 370)
    grad.addColorStop(0, '#688ab8')
    grad.addColorStop(0.86, '#bad5fa')
    grad.addColorStop(1, '#fff6dd')
    c.fillStyle = grad
    c.beginPath()
    c.arc(0, 0, 370, 0, 7)
    c.fill()
    c.clip()
    for (let i = 0; i < 700; i++) {
      c.fillStyle = 'rgba(20,49,93,.043)'
      c.beginPath()
      c.arc(rng() * 768 - 384, rng() * 768 - 384, rng() * 46, 0, 7)
      c.fill()
    }
    c.shadowBlur = 5
    c.shadowColor = '#1a2359'
    c.fillStyle = '#fffbe2'
    c.textAlign = 'center'
    c.font = '52px "Instrument Serif"'
    for (let i = 0; i < 60; i++) {
      c.fillRect(-1, -354, 3, i % 5 ? 10 : 20)
      if (i % 5 === 0)
        c.fillText(
          [
            'XII',
            'I',
            'II',
            'III',
            'IV',
            'V',
            'VI',
            'VII',
            'VIII',
            'IX',
            'X',
            'XI',
          ][i / 5],
          0,
          -279,
        )
      c.rotate(Math.PI / 30)
    }
  })
  const moon = group(root, 0.47, 0.8, -2.2)
  plane(moon, 3.36, 3.36, dial)
  const hand = group(moon)
  box(hand, 0.018, 1.15, 0.01, ink(0xffeed5), 0, 0.55, 0.012)
  hand.rotation.z = Math.PI / 30
  box(moon, 0.034, 0.74, 0.02, ink(0xffecd4), 0, 0.37, 0.016)
  const view = group(root)
  view.visible = false
  box(view, 1.83, 1.22, 0.05, dark)
  box(view, 1.75, 1.14, 0.035, brass, 0, 0, 0.04)
  const pane = print(840, 520, (c, w, h) => c.drawImage(image, 0, 0, w, h))
  plane(view, 1.7, 1.09, pane, 0, 0, 0.065)
  box(view, 0.023, 1.1, 0.03, dark, 0.4, 0, 0.09)
  box(view, 1.88, 0.053, 0.08, brass, 0, -0.61, 0.1)
  view.position.set(0, 0, 1.08)
  const platform = group(root, 5, -0.32, 0.22)
  box(platform, 1.8, 0.44, 0.08, dark)
  box(platform, 0.05, 0.65, 0.06, brass, 0, -0.52)
  plane(
    platform,
    1.74,
    0.34,
    caption('STATION   /   ' + year, '#ffebba', '64px Georgia'),
    0,
    0,
    0.048,
  )
  const tunnel = mesh(
    root,
    new T.RingGeometry(0.36, 15, 48),
    ink(0x020610),
    0,
    0,
    3,
  )
  tunnel.visible = false
  const route = { u: 0.25 }
  function update() {
    cars.forEach((c, i) => {
      const u = route.u - (i * 1.8) / track.getLength()
      c.visible = u > 0
      if (!c.visible) return
      const d = track.getTangentAt(u)
      c.position.copy(track.getPointAt(u))
      c.rotation.order = 'YXZ'
      c.rotation.y = -Math.atan2(d.z, d.x)
      c.rotation.z = Math.asin(d.y)
    })
  }
  const keyLight = new T.PointLight(0xffc880, 0, 12)
  keyLight.position.set(1, 1, 2)
  root.add(keyLight)
  const gears = group(root, 0.15, 0.38, 1.66)
  const wheels = []
  for (let i = 0; i < 2; i++) {
    const wheel = group(gears, i ? 0.54 : -0.49, 0, 0)
    mesh(wheel, new T.RingGeometry(0.31, 0.47, 40), brass)
    for (let j = 0; j < 16; j++) {
      const a = ((j + i * 0.5) * Math.PI) / 8
      box(
        wheel,
        0.09,
        0.1,
        0.056,
        brass,
        0.486 * Math.cos(a),
        0.486 * Math.sin(a),
      ).rotation.z = a
    }
    for (let j = 0; j < 3; j++)
      box(wheel, 0.72, 0.062, 0.08, brass).rotation.z = (j * Math.PI) / 3
    combine(wheel)
    wheels.push(wheel)
  }
  gears.visible = p.motion === 1
  const reflect = plane(
    view,
    1.54,
    0.27,
    caption(row.endingMessage, '#fff3cc', '56px "Noto Serif Thai"'),
    0,
    -0.18,
    0.15,
  )
  reflect.visible = false
  function enter(tl) {
    if (p.motion === 1) {
      wheels.forEach((w, i) =>
        tl.to(
          w.rotation,
          { z: i ? -4 : 4, duration: 2.6, ease: 'power2.inOut' },
          0,
        ),
      )
      tl.from(gears.scale, { x: 2.65, y: 2.65, duration: 1.5 }, 0)
        .to(gears.position, { z: -4, y: 1, duration: 1.17 }, 1.16)
        .from(hand.rotation, { z: 2.18, duration: 2.5 }, 0)
        .set(gears, { visible: false }, 2.32)
    }
    if (p.motion === 0)
      tl.from(root.rotation, { z: 0.23, duration: 2.8 }, 0).from(
        root.position,
        { z: 1.64, x: 2.6, duration: 2.65, ease: 'sine.inOut' },
        0,
      )
    if (p.motion === 2)
      tl.fromTo(
        pane.map.offset,
        { x: 0 },
        { x: 0.13, duration: 1.45, yoyo: true, repeat: 1 },
        0,
      )

    if (p.motion === 1) tl.from(moon.position, { y: -4, duration: 1.16 }, 0)
    if (p.motion === 2)
      tl.set(view, { visible: true }, 0)
        .from(view.position, { z: 3.4, duration: 1.34 }, 0)
        .to(view.position, { x: -6, duration: 0.87 }, 1.46)
    tl.to(route, { u: 0.58, duration: 3.2, ease: 'sine.inOut' }, 0.23)
    if (p.path === 0)
      tl.from(cam.position, { y: -1.08, z: 8.5, duration: 1.65 }, 0).fromTo(
        cam.position,
        { x: -0.65 },
        { x: 0, duration: 2.1, ease: 'sine.inOut' },
        1.3,
      )
    if (p.path === 1)
      tl.from(
        cam.position,
        { x: 0.46, y: 0.8, z: 4.9, duration: 3.45, ease: 'sine.inOut' },
        0,
      )
    if (p.path === 2)
      tl.from(cam.position, { x: -0.38, z: 5.45, duration: 1.65 }, 0).from(
        cam.rotation,
        { z: 0.12, duration: 2.2 },
        1,
      )
    tl.set(view, { visible: false }, 3.45)
  }
  function turn(tl, n) {
    if (p.motion === 1) {
      wheels.forEach((w, i) =>
        tl.to(w.rotation, { z: i ? '-=1.57' : '+=1.57', duration: 0.96 }, 0),
      )
      tl.set(gears, { visible: true }, 0)
        .fromTo(
          gears.position,
          { z: 1, y: 0 },
          { z: -3, y: 0.8, duration: 1.38 },
          0,
        )
        .to(hand.rotation, { z: '-=.52', duration: 0.92 }, 0)
        .set(gears, { visible: false })
      return
    }
    if (p.motion === 2) {
      tl.fromTo(
        pane.map.offset,
        { x: 0.22 },
        { x: 0, duration: 2.8 },
        0,
      ).fromTo(pane.map.repeat, { x: 0.78 }, { x: 1, duration: 2.8 }, 0)
    }

    tl.to(
      route,
      { u: 0.577 + 0.006 * (n % 4), duration: 1.24, ease: 'sine.inOut' },
      0,
    )
      .to(
        cam.position,
        { x: -0.2, y: -0.27, z: 3.98, duration: 1.27, ease: 'sine.inOut' },
        0,
      )
      .set(view, { visible: true }, 0.52)
      .fromTo(
        view.position,
        { x: 3.1, y: -0.23, z: 1 },
        { x: -0.18, y: -0.23, z: 1, duration: 0.85 },
        0.57,
      )
      .to(view.position, { x: -3, duration: 0.81 }, 2.04)
      .to(cam.position, { x: 0, y: 0, z: 7, duration: 1.3 }, 2.13)
      .set(view, { visible: false })
  }
  function finish(tl) {
    if (p.end === 1)
      tl.to(
        moon.scale,
        { x: 1.42, y: 1.42, duration: 1.41, ease: 'sine.inOut' },
        0,
      ).to(moon.position, { x: 0, y: 0.27, z: -0.35, duration: 0.95 }, 0)
    if (p.end === 2)
      tl.set(reflect, { visible: true }, 0)
        .set(view, { visible: true }, 0)
        .fromTo(
          view.position,
          { x: 3, z: 2 },
          { x: 0, y: 0, duration: 0.68 },
          0,
        )
        .to(
          view.position,
          { z: 1, x: -4.6, duration: 1.48, ease: 'power2.inOut' },
          1.38,
        )
        .set(view, { visible: false })
    tl.to(keyLight, { intensity: 2.9, duration: 1.23 }, 1.1)
    tl.set(tunnel, { visible: p.end === 0 }, 0)
      .fromTo(
        tunnel.scale,
        { x: 12, y: 12 },
        { x: 0.001, y: 0.001, duration: 1.08, ease: 'sine.in' },
        0,
      )
      .to(route, { u: 0.613, duration: 2.45, ease: 'sine.inOut' }, 0)
      .to(hand.rotation, { z: 0, duration: 1 }, 0.24)
      .to(platform.position, { x: 0.25, y: -1.58, duration: 0.94 }, 1)
      .to(lit.color, { r: 1, g: 0.53, b: 0.12, duration: 0.7 }, 1)
      .to(dial.color, { r: 1.45, g: 1.29, b: 1.07, duration: 1 }, 1)
      .to(tunnel.scale, { x: 14, y: 14, duration: 1.44, ease: 'sine.out' }, 1.1)
      .to(
        cam.position,
        {
          x: 0.38,
          y: p.end === 1 ? 0.12 : -0.1,
          z: p.end === 2 ? 7.3 : 8.15,
          duration: 1.4,
        },
        1,
      )
      .set(tunnel, { visible: false })
  }
  return { enter, turn, finish, update }
}

import * as T from 'three'
export const palette = {
  midnight: '#0B0D2B',
  navy: '#151337',
  violet: '#302063',
  purple: '#7952C7',
  lavender: '#C5B6FF',
  cyan: '#92E8FF',
  pink: '#FFD6F3',
  rose: '#F5A9CE',
  gold: '#FFD98E',
  moon: '#FFF5FF',
  paper: '#FFF0DA',
}
for (const [name, c] of Object.entries(palette))
  document.documentElement.style.setProperty('--' + name, c)
const P = palette,
  tau = Math.PI * 2
const vert = `varying vec2 v;varying vec3 n,d;
void main(){v=uv;vec4 p=modelViewMatrix*vec4(position,1.);
n=normalize(normalMatrix*normal);d=normalize(-p.xyz);gl_Position=projectionMatrix*p;}`
const crystal = `varying vec3 n,d;uniform float t;uniform vec3 tint;
void main(){
 vec3 N=normalize(n),D=normalize(d);
 vec3 R=reflect(-D,N),b=refract(-D,N,.69);
 float f=pow(1.-abs(dot(D,N)),2.);
 vec3 rainbow=.5+.5*cos(vec3(0.,2.,4.)+R.y*6.+b.x*8.+t*.3);
 float flash=pow(max(0.,sin(9.*R.x+R.y*6.+t*.45)),10.);
 vec3 c=mix(tint,rainbow,.32)+f*.7+flash*.42+max(0.,R.y)*.28;
 gl_FragColor=vec4(c,.41+f*.5+flash*.22);
}`
const mist = `varying vec2 v;uniform float t;uniform vec3 tint;
void main(){
 float u=v.x*7.+.23*t;
 float y=v.y-.64-.15*sin(u*.7)-.055*sin(u*2.);
 float glow=exp(-abs(y)*8.)*(.55+.45*sin(25.*v.x+.24*t+y*1.8));
 gl_FragColor=vec4(mix(tint,vec3(.35,.85,1.),v.x),glow*.24);
}`
export function mesh(parent, g, m, x = 0, y = 0, z = 0) {
  const o = new T.Mesh(g, m)
  o.position.set(x, y, z)
  parent.add(o)
  return o
}
const basic = (color) => new T.MeshBasicMaterial({ color, side: T.DoubleSide })
function batch(parent, g, m, n, place) {
  const a = new T.InstancedMesh(g, m, n)
  for (let i = 0; i < n; i++) {
    const o = new T.Object3D()
    place(o, i)
    o.updateMatrix()
    a.setMatrixAt(i, o.matrix)
  }
  parent.add(a)
  return a
}
function ringTilt(planet, sign, mobile) {
  const ring = planet.children[0]
  ring.rotation.order = 'ZXY'
  ring.rotation.z = mobile ? sign * 0.24 : 0
}
function starShape() {
  const shape = new T.Shape()
  for (let i = 0; i < 10; i++) {
    let r = i % 2 ? 0.45 : 1
    shape[i ? 'lineTo' : 'moveTo'](
      r * Math.sin((i * Math.PI) / 5),
      r * Math.cos((i * Math.PI) / 5),
    )
  }
  shape.closePath()
  return new T.ExtrudeGeometry(shape, { depth: 0.12, bevelEnabled: false })
}
function ribbon() {
  const points = [],
    indices = []
  for (let i = 0; i <= 64; i++) {
    const u = i / 64,
      y = u * 7 - 3.5
    for (const s of [-1, 1])
      points.push(
        0.66 * Math.sin(u * 8) + 0.115 * s * Math.cos(u * 16),
        y,
        Math.sin(u * 7) + s * 0.15 * Math.sin(u * 16),
      )
    let k = i * 2
    if (i) indices.push(k - 2, k - 1, k, k, k - 1, k + 1)
  }
  const g = new T.BufferGeometry()
  g.setAttribute('position', new T.Float32BufferAttribute(points, 3))
  g.setIndex(indices)
  g.computeVertexNormals()
  return g
}
export function realm() {
  const world = new T.Scene(),
    eye = new T.PerspectiveCamera(50, 1, 0.08, 55)
  world.fog = new T.FogExp2(0x382062, 0.035)
  world.add(new T.HemisphereLight(0xffeaff, 0x6342ad, 2))
  const sun = new T.DirectionalLight(0xffdeb1, 3)
  sun.position.set(-4, 7, 3)
  world.add(sun)
  const uniforms = { t: { value: 0 }, tint: { value: new T.Color(P.lavender) } }
  const shader = (fragmentShader) =>
    new T.ShaderMaterial({
      uniforms,
      vertexShader: vert,
      fragmentShader,
      transparent: true,
      depthWrite: false,
      side: T.DoubleSide,
      forceSinglePass: true,
    })
  const air = mesh(world, new T.PlaneGeometry(1, 1), shader(mist), 0, 0, -9)
  air.material.blending = T.AdditiveBlending
  const sides = []
  for (let sign of [-1, 1]) {
    const group = new T.Group()
    world.add(group)
    const gems = new T.Group()
    group.add(gems)
    const gemMat = shader(crystal)
    for (let i = 0; i < 9; i++) {
      let geo = new T.OctahedronGeometry(1)

      const g = mesh(
        gems,
        geo,
        gemMat,
        sign * (Math.sin(i * 31) * 0.45 - 0.25),
        -2.15 + (i % 3) * 2.54 + Math.sin(i) * 0.54,
        (i % 3) * 0.27,
      )
      g.scale.set(0.18 + (i % 3) * 0.13, 0.6 + (i % 4) * 0.29, 0.34)
      g.rotation.z = sign * (i % 2 ? 0.42 : -0.46)
    }
    const stream = mesh(
      group,
      ribbon(),
      new T.MeshStandardMaterial({
        color: P.rose,
        metalness: 0.28,
        roughness: 0.39,
        side: T.DoubleSide,
        transparent: true,
        opacity: 0.72,
      }),
      0,
      -0.65,
      0.55,
    )
    const planet = mesh(
      group,
      new T.SphereGeometry(0.48, 32, 20),
      new T.MeshStandardMaterial({ color: sign < 0 ? P.purple : P.rose }),
      -sign * 1.52,
      sign * 0.8 + 0.56,
      -2,
    )
    const ring = mesh(planet, new T.RingGeometry(0.62, 0.86, 60), basic(P.gold))
    ring.rotation.x = 1.38
    planet.rotation.z = sign * 0.39
    const stars = batch(group, starShape(), basic(P.moon), 16, (o, i) => {
      o.position.set(
        -sign * (0.42 + ((i * 13) % 9) * 0.41),
        Math.sin(i * 34 + sign) * 4,
        -(i % 4) * 1.3,
      )
      o.scale.setScalar(0.045 + (0.107 * (i % 3)) / 2)
      o.rotation.z = i * 0.71
    })
    const garden = new T.Group()
    group.add(garden)
    for (let i = 0; i < 3; i++) {
      const frame = mesh(
        garden,
        new T.BoxGeometry(0.77, 0.93, 0.034),
        basic(P.paper),
        -sign * (1.4 + i * 0.7),
        0.3 + Math.sin(i * 4 + sign) * 1.1,
        -1,
      )
      frame.rotation.z = 0.35 * Math.cos(i + sign)
      mesh(
        frame,
        new T.PlaneGeometry(0.67, 0.66),
        basic(P.lavender),
        0,
        0.075,
        0.02,
      )
    }
    const petal = new T.SphereGeometry(1, 10, 6)
    for (let j = 0; j < 3; j++) {
      const flower = new T.Group()
      garden.add(flower)
      flower.position.set(-sign * (j * 0.54 + 0.34), -1 + 0.45 * j, 0.58)
      batch(
        flower,
        petal,
        basic([P.rose, P.moon, P.lavender][j]),
        5 + j,
        (o, i) => {
          let a = (i * tau) / (5 + j)
          o.position.set(0.22 * Math.cos(a), 0.22 * Math.sin(a), 0)
          o.scale.set(0.25, 0.13, 0.07)
          o.rotation.z = a
        },
      )
      mesh(flower, new T.SphereGeometry(0.14, 12, 8), basic(P.gold), 0, 0, 0.07)
    }
    const butterfly = new T.Group()
    garden.add(butterfly)
    for (const s of [-1, 1]) {
      const wing = mesh(butterfly, petal, basic(P.gold), s * 0.12, 0, 0)
      wing.scale.set(0.12, 0.21, 0.045)
      wing.rotation.z = -s * 0.6
    }
    const ship = new T.Group()
    group.add(ship)
    batch(
      ship,
      new T.BoxGeometry(0.068, 0.068, 0.055),
      basic(sign < 0 ? P.cyan : '#ff9955'),
      11,
      (o, i) => {
        const code = [2, 6, 7, 8, 10, 11, 12, 13, 14, 15, 19][i]
        o.position.set(
          ((code % 5) - 2) * 0.068,
          (2 - Math.floor(code / 5)) * 0.068,
          0,
        )
      },
    )
    group.userData.ship = ship
    const rocks = batch(
      group,
      new T.DodecahedronGeometry(0.33),
      new T.MeshStandardMaterial({ color: P.purple }),
      11,
      (o, i) => {
        o.position.set(-sign * (i % 4) * 0.68, Math.sin(i * 8) * 2.9, -i % 5)
        o.scale.setScalar(0.24 + (i % 3) * 0.24)
        o.rotation.z = i
      },
    )
    sides.push({
      sign,
      group,
      gems,
      planet,
      stream,
      stars,
      garden,
      rocks,
      butterfly,
    })
  }
  let last = '',
    photo = null
  function frame(renderer, t, x, y, kind, low, travel) {
    const w = innerWidth,
      h = innerHeight,
      a = w / h,
      mobile = a < 0.95
    if (last !== kind) {
      last = kind
      uniforms.tint.value.set(
        kind === 'universe' ? P.rose : kind === 'arcade' ? P.cyan : P.lavender,
      )
      if (kind !== 'memory' && photo) {
        for (const { garden } of sides)
          for (let i = 0; i < 3; i++) {
            const mat = garden.children[i].children[0].material
            mat.map = null
            mat.needsUpdate = true
          }
        photo.dispose()
        photo = null
      }
      if (kind === 'memory' && !photo) {
        photo = new T.TextureLoader().load('/fragments/garden.webp')
        photo.colorSpace = T.SRGBColorSpace
        for (const { garden } of sides)
          for (let i = 0; i < 3; i++)
            garden.children[i].children[0].material.map = photo
      }
    }
    uniforms.t.value = t
    eye.aspect = a
    eye.position.set(x * 0.23, y * -0.2, 8 + travel)
    eye.updateProjectionMatrix()
    air.scale.set(18 * a, 18, 1)
    air.visible = !low
    for (const {
      sign,
      group,
      gems,
      planet,
      stream,
      stars,
      garden,
      rocks,
      butterfly,
    } of sides) {
      group.position.x = sign * 3.61 * a
      group.scale.x = mobile ? 0.5 : 1
      gems.visible = kind !== 'memory'
      gems.position.y = 0.18 * Math.sin(t * 0.31 + sign)
      gems.children.forEach((g, i) => {
        g.rotation.y = i + t * 0.16
        g.visible = !low || i < 4
      })
      stream.visible = !low && kind !== 'arcade'
      stream.rotation.y = 0.56 * Math.sin(t * 0.4 + sign)
      planet.visible =
        (kind === 'arcade' || kind === 'universe') && (!mobile || sign === 1)
      planet.rotation.z = mobile ? 0 : sign * 0.39
      planet.scale.set(1, mobile ? 0.5 : 1, mobile ? 0.5 : 1)
      ringTilt(planet, sign, mobile)
      planet.position.x = -sign * (mobile ? 0.53 : 1.6)
      planet.position.y = 1.35 + 0.26 * Math.sin(t * 0.4 + sign)
      stars.rotation.x = 0.08 * Math.sin(t * 0.33)
      stars.count = low || mobile ? 4 : 10
      stars.scale.set(mobile ? 0.55 : 1, mobile ? 0.28 : 1, 1)
      stars.position.y = mobile ? 1.8 : 0
      garden.visible = kind === 'memory'
      garden.scale.set(mobile ? 0.5 : 1, mobile ? 0.36 : 1, mobile ? 0.4 : 1)
      garden.position.x = mobile ? sign * 0.1 : 0
      butterfly.position.set(
        -sign * (1.65 + Math.cos(t * 0.6)),
        1.25 + Math.sin(t) * 0.36,
        1,
      )
      butterfly.scale.x = 0.65 + 0.35 * Math.cos(8 * t)
      const ship = group.userData.ship
      ship.visible = kind === 'arcade'
      ship.position.set(
        -sign * (mobile ? 0.65 : 1.85 + 0.44 * Math.sin(t)),
        0.2 + Math.sin(t * 1.7 + sign) * 0.32,
        -0.6,
      )
      ship.rotation.z = -sign * 0.47
      rocks.visible = kind === 'arcade'
      rocks.rotation.x = t * 0.09
    }
    renderer.setViewport(0, 0, w, h)
    renderer.clear()
    renderer.render(world, eye)
    renderer.clearDepth()
  }
  return frame
}
export function pen(parent) {
  const g = new T.Group()
  parent.add(g)
  const gold = new T.MeshStandardMaterial({
    color: P.gold,
    metalness: 0.42,
    roughness: 0.28,
  })
  mesh(g, new T.ConeGeometry(0.064, 0.23, 10), gold, 0, 0.115).rotation.z =
    Math.PI
  mesh(
    g,
    new T.CylinderGeometry(0.056, 0.065, 0.95, 12),
    new T.MeshStandardMaterial({ color: P.violet }),
    0,
    0.7,
  )
  for (const y of [0.23, 0.32, 1.18])
    mesh(g, new T.CylinderGeometry(0.075, 0.075, 0.048, 12), gold, 0, y)
  mesh(g, new T.OctahedronGeometry(0.12), basic(P.cyan), 0, 1.3)
  g.rotation.z = -0.73
  g.visible = false
  return g
}
export function island(parent) {
  const root = new T.Group()
  parent.add(root)
  root.position.y = -0.132
  mesh(
    root,
    new T.CylinderGeometry(0.118, 0.103, 0.013, 10),
    new T.MeshStandardMaterial({ color: P.violet }),
  )
  mesh(
    root,
    new T.CylinderGeometry(0.119, 0.119, 0.002, 10),
    new T.MeshStandardMaterial({ color: P.purple, emissive: 0x303a98 }),
    0,
    0.006,
  )
  mesh(
    root,
    new T.ConeGeometry(0.103, 0.05, 10),
    new T.MeshStandardMaterial({ color: P.purple }),
    0,
    -0.031,
  ).rotation.z = Math.PI
  mesh(root, new T.CylinderGeometry(0.12, 0.12, 0.002, 10), basic(P.cyan))
  return root
}
